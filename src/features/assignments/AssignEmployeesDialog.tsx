import { LoaderCircle } from 'lucide-react'
import { useMemo, useState, type BaseSyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { Notice } from '@/components/shared/Notice'
import { PaginationBar } from '@/components/shared/PaginationBar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAllowanceOverview } from '@/features/allowances/allowance-overview-queries'
import type { AllowanceOverviewItem } from '@/features/allowances/allowance-overview-types'
import { Days } from '@/features/assignments/AllowancePanel'
import { getAssignmentErrorKey } from '@/features/assignments/assignment-errors'
import { useAssignEmployees } from '@/features/assignments/assignment-queries'
import { getErrorMessageKey } from '@/lib/api-error'
import { getTodayInRiyadh, isValidDateOnly } from '@/lib/dates'
import { formatNumber } from '@/lib/format'
import { useSingleSubmit } from '@/lib/use-single-submit'

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const DEFAULT_PAGE_SIZE = 10

/**
 * The allowance year is the trip's planned start year when there is one,
 * otherwise the current Gregorian year in Asia/Riyadh. Date-only strings are
 * read as text, never through a timestamp.
 */
function getAllowanceYear(plannedStartDate: string | null): number {
  const date =
    plannedStartDate !== null && isValidDateOnly(plannedStartDate)
      ? plannedStartDate
      : getTodayInRiyadh()
  return Number(date.slice(0, 4))
}

/**
 * Remaining days exactly as returned by the backend. The balance is conveyed by
 * text as well as color: zero and negative balances carry a label.
 */
function RemainingBalance({ days }: { days: number }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge
        variant={days < 0 ? 'destructive' : days === 0 ? 'warning' : 'success'}
      >
        <Days value={days} />
      </Badge>
      {days <= 0 && (
        <span className="text-xs text-muted-foreground">
          {t(days < 0 ? 'reports.exceeded' : 'reports.exhausted')}
        </span>
      )}
    </div>
  )
}

interface AssignEmployeesDialogProps {
  tripId: string
  /** Planned start date (`YYYY-MM-DD`) of the trip, if any. */
  plannedStartDate: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Ids already assigned to this trip; they cannot be selected again. */
  assignedIds: ReadonlySet<string>
  onAssigned: () => void
}

export function AssignEmployeesDialog({
  tripId,
  plannedStartDate,
  open,
  onOpenChange,
  assignedIds,
  onAssigned,
}: AssignEmployeesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        // Mounted only while open: selection, paging and errors start fresh each time.
        <AssignEmployeesContent
          tripId={tripId}
          year={getAllowanceYear(plannedStartDate)}
          assignedIds={assignedIds}
          onClose={() => onOpenChange(false)}
          onAssigned={onAssigned}
        />
      )}
    </Dialog>
  )
}

function AssignEmployeesContent({
  tripId,
  year,
  assignedIds,
  onClose,
  onAssigned,
}: {
  tripId: string
  year: number
  assignedIds: ReadonlySet<string>
  onClose: () => void
  onAssigned: () => void
}) {
  const { t } = useTranslation()
  const [page, setPage] = useState(0)
  const [size, setSize] = useState<number>(DEFAULT_PAGE_SIZE)
  // Whole rows are kept (not just ids) so selections made on other pages can
  // still be named and checked for allowance.
  const [selected, setSelected] = useState<
    ReadonlyMap<string, AllowanceOverviewItem>
  >(new Map())
  const [showRequired, setShowRequired] = useState(false)

  // One paginated request supplies the employees (active and inactive), their
  // status and their balances for `year`; no per-employee requests are made.
  const employees = useAllowanceOverview(year, { page, size })
  const assign = useAssignEmployees(tripId)

  const isSelectable = (employee: AllowanceOverviewItem) =>
    employee.isActive && !assignedIds.has(employee.employeeId)

  // Anyone assigned since the selection was made (e.g. a stale-data refresh) drops out.
  const selectedEmployees = useMemo(
    () => [...selected.values()].filter((e) => !assignedIds.has(e.employeeId)),
    [selected, assignedIds],
  )

  const toggle = (employee: AllowanceOverviewItem, checked: boolean) => {
    setShowRequired(false)
    setSelected((current) => {
      const next = new Map(current)
      if (checked) next.set(employee.employeeId, employee)
      else next.delete(employee.employeeId)
      return next
    })
  }

  const pageRows = employees.data?.content
  const selectableOnPage = pageRows?.filter(isSelectable) ?? []
  const selectedOnPage = selectableOnPage.filter((e) =>
    selected.has(e.employeeId),
  )
  const allOnPageSelected =
    selectableOnPage.length > 0 &&
    selectedOnPage.length === selectableOnPage.length

  const togglePage = (checked: boolean) => {
    setShowRequired(false)
    setSelected((current) => {
      const next = new Map(current)
      for (const employee of selectableOnPage) {
        if (checked) next.set(employee.employeeId, employee)
        else next.delete(employee.employeeId)
      }
      return next
    })
  }

  const submit = useSingleSubmit(async (event?: BaseSyntheticEvent) => {
    event?.preventDefault()
    if (selectedEmployees.length === 0) {
      setShowRequired(true)
      return
    }
    try {
      // One request for every selected employee (all-or-nothing on the server).
      await assign.mutateAsync(selectedEmployees.map((e) => e.employeeId))
    } catch {
      // Shown through `assign.error`; the selection is kept.
      return
    }
    onAssigned()
    onClose()
  })

  const columns: DataTableColumn<AllowanceOverviewItem>[] = [
    {
      id: 'select',
      className: 'w-px',
      header: (
        <Checkbox
          checked={
            allOnPageSelected
              ? true
              : selectedOnPage.length > 0
                ? 'indeterminate'
                : false
          }
          disabled={selectableOnPage.length === 0 || assign.isPending}
          aria-label={t('accessibility.selectAllRows')}
          onCheckedChange={(checked) => togglePage(checked === true)}
        />
      ),
      cell: (employee) => (
        <Checkbox
          checked={selected.has(employee.employeeId)}
          disabled={!isSelectable(employee) || assign.isPending}
          aria-label={`${t('accessibility.selectRow')}: ${employee.firstName} ${employee.lastName}`}
          onCheckedChange={(checked) => toggle(employee, checked === true)}
        />
      ),
    },
    {
      id: 'employeeNumber',
      header: t('employees.employeeNumber'),
      cell: (employee) => <bdi dir="ltr">{employee.employeeNumber}</bdi>,
    },
    {
      id: 'fullName',
      header: t('employees.fullName'),
      cell: (employee) => (
        <div className="flex flex-col items-start gap-1">
          <bdi>{`${employee.firstName} ${employee.lastName}`}</bdi>
          {assignedIds.has(employee.employeeId) && (
            <span className="text-xs text-muted-foreground">
              {t('assignments.duplicate')}
            </span>
          )}
        </div>
      ),
      className: 'whitespace-nowrap',
    },
    {
      id: 'consumedDays',
      header: t('allowance.consumedDays'),
      cell: (employee) => <Days value={employee.consumedDays} />,
    },
    {
      id: 'remainingAllowance',
      header: t('assignments.remainingAllowance'),
      cell: (employee) => <RemainingBalance days={employee.remainingDays} />,
    },
  ]

  return (
    <DialogContent
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl"
      onInteractOutside={(event) => assign.isPending && event.preventDefault()}
      onEscapeKeyDown={(event) => assign.isPending && event.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>{t('assignments.assign')}</DialogTitle>
        <DialogDescription>
          {t('assignments.selectEmployees')}
        </DialogDescription>
      </DialogHeader>

      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        {assign.isError && (
          <Notice variant="error">
            {t(getAssignmentErrorKey(assign.error, 'assign'))}
          </Notice>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">
            {t('assignments.availableEmployees')}
          </h3>
          <p aria-live="polite" className="text-muted-foreground">
            {t('assignments.selectedCount', {
              count: formatNumber(selectedEmployees.length),
            })}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          {t('allowance.year')}: <bdi dir="ltr">{String(year)}</bdi>
        </p>

        <DataTable
          columns={columns}
          rows={pageRows}
          getRowKey={(employee) => employee.employeeId}
          caption={t('assignments.availableEmployees')}
          isLoading={employees.isPending}
          isRefreshing={employees.isFetching && !employees.isPending}
          errorMessage={
            employees.isError
              ? t(getErrorMessageKey(employees.error))
              : undefined
          }
          retryLabel={t('actions.retry')}
          onRetry={() => void employees.refetch()}
          emptyMessage={t('assignments.noEligibleEmployees')}
          skeletonRows={5}
        />

        {employees.data && employees.data.totalElements > 0 && (
          <PaginationBar
            page={employees.data.page}
            size={employees.data.size}
            totalElements={employees.data.totalElements}
            totalPages={employees.data.totalPages}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            disabled={employees.isFetching}
            onPageChange={setPage}
            // Changing the page size returns to the first page; selection is kept.
            onPageSizeChange={(next) => {
              setSize(next)
              setPage(0)
            }}
          />
        )}

        {showRequired && selectedEmployees.length === 0 && (
          <p role="alert" className="text-xs text-destructive">
            {t('assignments.selectAtLeastOne')}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={assign.isPending}
            onClick={onClose}
          >
            {t('actions.cancel')}
          </Button>
          {/* Never disabled because of allowance; only while the request runs. */}
          <Button type="submit" disabled={assign.isPending}>
            {assign.isPending ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden />
                {t('common.processing')}
              </>
            ) : (
              t('assignments.assign')
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
