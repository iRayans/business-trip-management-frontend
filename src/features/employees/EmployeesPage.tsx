import { Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { Notice } from '@/components/shared/Notice'
import { PaginationBar } from '@/components/shared/PaginationBar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CreateEmployeeDialog } from '@/features/employees/CreateEmployeeDialog'
import { EditEmployeeDialog } from '@/features/employees/EditEmployeeDialog'
import { EmployeeRowActions } from '@/features/employees/EmployeeRowActions'
import { getEmployeeErrorKey } from '@/features/employees/employee-errors'
import { useEmployeesPage } from '@/features/employees/employee-queries'
import type { Employee } from '@/features/employees/employee-types'
import { SetActiveDialog } from '@/features/employees/SetActiveDialog'
import {
  EmployeeTripsReportDialog,
  type ReportEmployee,
} from '@/features/reports/EmployeeTripsReportDialog'

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const DEFAULT_PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300

type SuccessKey =
  | 'employees.createSuccess'
  | 'employees.updateSuccess'
  | 'employees.activateSuccess'
  | 'employees.deactivateSuccess'

function parsePositiveInt(value: string | null): number | null {
  return value !== null && /^[1-9][0-9]*$/.test(value) ? Number(value) : null
}

export function EmployeesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  // The URL holds a one-based page number; the API is zero-based.
  const requestedPage = parsePositiveInt(searchParams.get('page')) ?? 1
  const requestedSize = parsePositiveInt(searchParams.get('size'))
  const size =
    PAGE_SIZE_OPTIONS.find((option) => option === requestedSize) ??
    DEFAULT_PAGE_SIZE
  const page = requestedPage - 1

  // The committed search lives in the URL; `searchInput` is what is being typed.
  const search = (searchParams.get('search') ?? '').trim()
  const [searchInput, setSearchInput] = useState(search)
  const [syncedSearch, setSyncedSearch] = useState(search)
  // Keeps the input in step when the URL changes by other means (e.g. Back).
  if (search !== syncedSearch) {
    setSyncedSearch(search)
    if (search !== searchInput.trim()) setSearchInput(search)
  }

  const employees = useEmployeesPage({
    page,
    size,
    search: search || undefined,
  })
  const data = employees.data

  // Debounced: a changed search goes to the URL and returns to the first page.
  useEffect(() => {
    const next = searchInput.trim()
    if (next === search) return
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams)
      if (next) params.set('search', next)
      else params.delete('search')
      params.set('page', '1')
      setSearchParams(params, { replace: true })
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput, search, searchParams, setSearchParams])

  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [togglingEmployee, setTogglingEmployee] = useState<Employee | null>(
    null,
  )
  const [successKey, setSuccessKey] = useState<SuccessKey | null>(null)
  const [reportEmployee, setReportEmployee] = useState<ReportEmployee | null>(
    null,
  )

  const updatePaging = (nextPage: number, nextSize: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage + 1))
    params.set('size', String(nextSize))
    setSearchParams(params)
  }

  // A page past the end (stale link, or rows were removed) moves to the last real page.
  // Placeholder data (kept from the previous query) has totals for another page/size.
  const totalPages = employees.isPlaceholderData ? undefined : data?.totalPages
  useEffect(() => {
    if (totalPages !== undefined && totalPages > 0 && page > totalPages - 1) {
      const params = new URLSearchParams(searchParams)
      params.set('page', String(totalPages))
      params.set('size', String(size))
      setSearchParams(params, { replace: true })
    }
  }, [totalPages, page, size, searchParams, setSearchParams])

  const columns = useMemo<DataTableColumn<Employee>[]>(
    () => [
      {
        id: 'employeeNumber',
        header: t('employees.employeeNumber'),
        cell: (employee) => <bdi dir="ltr">{employee.employeeNumber}</bdi>,
      },
      {
        id: 'fullName',
        header: t('employees.fullName'),
        cell: (employee) => (
          <Link
            to={`/employees/${encodeURIComponent(employee.id)}`}
            className="font-medium underline-offset-4 hover:underline focus-visible:underline"
          >
            <bdi>{`${employee.firstName} ${employee.lastName}`}</bdi>
          </Link>
        ),
        className: 'whitespace-nowrap',
      },
      {
        id: 'phoneNumber',
        header: t('employees.phoneNumber'),
        cell: (employee) => <bdi dir="ltr">{employee.phoneNumber}</bdi>,
      },
      {
        id: 'actions',
        header: t('common.actions'),
        className: 'w-px whitespace-nowrap',
        stopRowClick: true,
        cell: (employee) => (
          <EmployeeRowActions
            employee={employee}
            onEdit={() => setEditingId(employee.id)}
            onReport={() => setReportEmployee(employee)}
            onToggleActive={() => setTogglingEmployee(employee)}
          />
        ),
      },
    ],
    [t],
  )

  const showSuccess = (key: SuccessKey) => setSuccessKey(key)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t('employees.list')}</h2>
          <p className="text-muted-foreground">{t('employees.description')}</p>
        </div>
        <Button
          onClick={() => {
            setSuccessKey(null)
            setCreating(true)
          }}
        >
          <Plus aria-hidden />
          {t('employees.add')}
        </Button>
      </div>

      {successKey && (
        <Notice
          variant="success"
          onDismiss={() => setSuccessKey(null)}
          dismissLabel={t('actions.close')}
        >
          {t(successKey)}
        </Notice>
      )}

      <div className="relative max-w-sm">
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
        rows={data?.content}
        getRowKey={(employee) => employee.id}
        caption={t('employees.list')}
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
        skeletonRows={size > 10 ? 10 : size}
        onRowClick={(employee) =>
          void navigate(`/employees/${encodeURIComponent(employee.id)}`)
        }
      />

      {data && data.totalElements > 0 && (
        <PaginationBar
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          disabled={employees.isFetching}
          onPageChange={(next) => updatePaging(next, size)}
          // Changing the page size returns to the first page.
          onPageSizeChange={(next) => updatePaging(0, next)}
        />
      )}

      <CreateEmployeeDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={() => showSuccess('employees.createSuccess')}
      />
      <EditEmployeeDialog
        employeeId={editingId}
        onClose={() => setEditingId(null)}
        onUpdated={() => showSuccess('employees.updateSuccess')}
      />
      <EmployeeTripsReportDialog
        open={reportEmployee !== null}
        onOpenChange={(open) => {
          if (!open) setReportEmployee(null)
        }}
        initialEmployee={reportEmployee ?? undefined}
      />
      <SetActiveDialog
        employee={togglingEmployee}
        onClose={() => setTogglingEmployee(null)}
        onDone={(activated) =>
          showSuccess(
            activated
              ? 'employees.activateSuccess'
              : 'employees.deactivateSuccess',
          )
        }
      />
    </div>
  )
}
