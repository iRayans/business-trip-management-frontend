import { FileDown, LoaderCircle, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getEmployeeErrorKey } from '@/features/employees/employee-errors'
import { useEmployeesPage } from '@/features/employees/employee-queries'
import type { Employee } from '@/features/employees/employee-types'
import { exportEmployeeTripsReport } from '@/features/reports/employee-trips-report-api'
import { getEmployeeTripsReportErrorKey } from '@/features/reports/report-errors'
import { TRIP_TYPES, type TripType } from '@/features/trips/trip-types'
import { getTodayInRiyadh } from '@/lib/dates'
import { saveBlob } from '@/lib/download'
import { formatNumber } from '@/lib/format'

/** Only what the report needs to name an employee. */
export type ReportEmployee = Pick<
  Employee,
  'id' | 'employeeNumber' | 'firstName' | 'lastName'
>

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const DEFAULT_PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300
/** How many Gregorian years (current year first) can be selected. */
const SELECTABLE_YEARS = 10
// Radix Select items cannot have an empty value, so "all" gets a sentinel.
const ALL = 'ALL'

const toReportEmployee = (employee: ReportEmployee): ReportEmployee => ({
  id: employee.id,
  employeeNumber: employee.employeeNumber,
  firstName: employee.firstName,
  lastName: employee.lastName,
})

interface EmployeeTripsReportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Selected when the dialog opens (e.g. from an employee row). */
  initialEmployee?: ReportEmployee
}

/**
 * The one place that builds and downloads the employee trips report; every
 * page opens this dialog instead of repeating the logic.
 */
export function EmployeeTripsReportDialog({
  open,
  onOpenChange,
  initialEmployee,
}: EmployeeTripsReportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        // Mounted only while open: selection, filters and errors start fresh each time.
        <ReportContent
          initialEmployee={initialEmployee}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  )
}

function ReportContent({
  initialEmployee,
  onClose,
}: {
  initialEmployee: ReportEmployee | undefined
  onClose: () => void
}) {
  const { t } = useTranslation()

  // Whole rows are kept (not just ids) so selections made on other pages or
  // under other searches can still be named and removed.
  const [selected, setSelected] = useState<ReadonlyMap<string, ReportEmployee>>(
    () =>
      new Map(
        initialEmployee
          ? [[initialEmployee.id, toReportEmployee(initialEmployee)]]
          : [],
      ),
  )
  const [currentYear] = useState(() => Number(getTodayInRiyadh().slice(0, 4)))
  const [year, setYear] = useState<number | null>(currentYear)
  const [type, setType] = useState<TripType | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState<number>(DEFAULT_PAGE_SIZE)

  // Debounced: a changed search returns to the first page; the selection is kept.
  useEffect(() => {
    const next = searchInput.trim()
    if (next === search) return
    const timer = window.setTimeout(() => {
      setSearch(next)
      setPage(0)
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput, search])

  // Active and inactive employees alike, from the existing paginated API.
  const employees = useEmployeesPage({
    page,
    size,
    search: search || undefined,
  })

  // One request at a time. The ref blocks a second click before the disabled
  // state has rendered.
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<unknown>(null)
  const [exported, setExported] = useState(false)
  const inFlight = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const resetResult = () => {
    setExportError(null)
    setExported(false)
  }

  const toggle = (employee: Employee, checked: boolean) => {
    resetResult()
    setSelected((current) => {
      const next = new Map(current)
      if (checked) next.set(employee.id, toReportEmployee(employee))
      else next.delete(employee.id)
      return next
    })
  }

  const remove = (id: string) => {
    resetResult()
    setSelected((current) => {
      const next = new Map(current)
      next.delete(id)
      return next
    })
  }

  const clear = () => {
    resetResult()
    setSelected(new Map())
  }

  const handleExport = async () => {
    if (inFlight.current || selected.size === 0) return
    inFlight.current = true
    setExporting(true)
    resetResult()
    try {
      const { blob, filename } = await exportEmployeeTripsReport({
        employeeIds: [...selected.keys()],
        year,
        type,
      })
      saveBlob(blob, filename)
      if (mounted.current) setExported(true)
    } catch (error) {
      if (mounted.current) setExportError(error)
    } finally {
      inFlight.current = false
      if (mounted.current) setExporting(false)
    }
  }

  const rows = employees.data?.content
  const columns: DataTableColumn<Employee>[] = [
    {
      id: 'select',
      className: 'w-px',
      header: null,
      cell: (employee) => (
        <Checkbox
          checked={selected.has(employee.id)}
          disabled={exporting}
          aria-label={`${t('accessibility.selectRow')}: ${employee.firstName} ${employee.lastName}`}
          onCheckedChange={(checked) => toggle(employee, checked === true)}
        />
      ),
    },
    {
      id: 'fullName',
      header: t('employees.fullName'),
      cell: (employee) => (
        <bdi>{`${employee.firstName} ${employee.lastName}`}</bdi>
      ),
      className: 'whitespace-nowrap',
    },
    {
      id: 'employeeNumber',
      header: t('employees.employeeNumber'),
      cell: (employee) => <bdi dir="ltr">{employee.employeeNumber}</bdi>,
    },
  ]

  const years = Array.from(
    { length: SELECTABLE_YEARS },
    (_, index) => currentYear - index,
  )

  return (
    <DialogContent
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl"
      onInteractOutside={(event) => exporting && event.preventDefault()}
      onEscapeKeyDown={(event) => exporting && event.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>{t('reports.employeeTripsReport.title')}</DialogTitle>
        <DialogDescription>
          {t('reports.employeeTripsReport.description')}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4">
        {exportError !== null && (
          <Notice variant="error">
            {t(getEmployeeTripsReportErrorKey(exportError))}
          </Notice>
        )}
        {exported && (
          <Notice variant="success">
            {t('reports.employeeTripsReport.exportSuccess')}
          </Notice>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="report-year">{t('common.year')}</Label>
            <Select
              value={year === null ? ALL : String(year)}
              onValueChange={(value) => {
                resetResult()
                setYear(value === ALL ? null : Number(value))
              }}
              disabled={exporting}
            >
              <SelectTrigger id="report-year" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>
                  {t('reports.employeeTripsReport.allYears')}
                </SelectItem>
                {years.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {String(option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="report-type">{t('trips.type')}</Label>
            <Select
              value={type ?? ALL}
              onValueChange={(value) => {
                resetResult()
                setType(TRIP_TYPES.find((option) => option === value) ?? null)
              }}
              disabled={exporting}
            >
              <SelectTrigger id="report-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t('common.all')}</SelectItem>
                {TRIP_TYPES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {t(`tripType.${option}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <section
          aria-labelledby="report-employees-title"
          className="flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="report-employees-title" className="font-semibold">
              {t('reports.employeeTripsReport.selectEmployees')}
            </h3>
            <div className="flex items-center gap-2">
              <p aria-live="polite" className="text-muted-foreground">
                {t('assignments.selectedCount', {
                  count: formatNumber(selected.size),
                })}
              </p>
              {selected.size > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={exporting}
                  onClick={clear}
                >
                  {t('actions.deselectAll')}
                </Button>
              )}
            </div>
          </div>

          {selected.size > 0 && (
            <ul className="flex flex-wrap gap-2">
              {[...selected.values()].map((employee) => {
                const name = `${employee.firstName} ${employee.lastName}`
                return (
                  <li key={employee.id}>
                    <Badge variant="secondary" className="h-6 gap-1.5">
                      <bdi>{name}</bdi>
                      <bdi dir="ltr" className="text-muted-foreground">
                        {employee.employeeNumber}
                      </bdi>
                      <button
                        type="button"
                        disabled={exporting}
                        aria-label={`${t('actions.remove')}: ${name}`}
                        className="rounded-sm hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
                        onClick={() => remove(employee.id)}
                      >
                        <X aria-hidden className="size-3" />
                      </button>
                    </Badge>
                  </li>
                )
              })}
            </ul>
          )}

          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t('employees.searchByNamePlaceholder')}
              aria-label={t('employees.searchByNamePlaceholder')}
              className="ps-8"
            />
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            getRowKey={(employee) => employee.id}
            caption={t('reports.employeeTripsReport.selectEmployees')}
            isLoading={employees.isPending}
            isRefreshing={employees.isFetching && !employees.isPending}
            errorMessage={
              employees.isError
                ? t(getEmployeeErrorKey(employees.error))
                : undefined
            }
            retryLabel={t('actions.retry')}
            onRetry={() => void employees.refetch()}
            emptyMessage={t(search ? 'common.noResults' : 'employees.empty')}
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
        </section>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={exporting}
          onClick={onClose}
        >
          {t('actions.cancel')}
        </Button>
        <Button
          type="button"
          disabled={exporting || selected.size === 0}
          onClick={() => void handleExport()}
        >
          {exporting ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden />
              {t('common.processing')}
            </>
          ) : (
            <>
              <FileDown aria-hidden />
              {t('actions.exportPdf')}
            </>
          )}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
