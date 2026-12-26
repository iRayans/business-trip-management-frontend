import { Check, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PaginationBar } from '@/components/shared/PaginationBar'
import { Input } from '@/components/ui/input'
import { getErrorMessageKey } from '@/lib/api-error'
import { useEmployeesPage } from '@/features/employees/employee-queries'
import type { Employee } from '@/features/employees/employee-types'
import type { LeaveEmployeeOption } from '@/features/leaves/leave-types'
import { cn } from '@/lib/utils'

const PAGE_SIZE_OPTIONS = [5, 10, 20] as const
const DEFAULT_PAGE_SIZE = 5
const SEARCH_DEBOUNCE_MS = 300

interface LeaveEmployeePickerProps {
  /** The whole selected employee, so it stays visible while the list is searched. */
  value: LeaveEmployeeOption | undefined
  onChange: (employee: LeaveEmployeeOption) => void
  disabled?: boolean
  /** Labels the group; the visible label is attached by the caller. */
  labelledBy: string
  invalid?: boolean
}

function toOption(employee: Employee): LeaveEmployeeOption {
  return {
    employeeId: employee.id,
    employeeNumber: employee.employeeNumber,
    employeeName: `${employee.firstName} ${employee.lastName}`.trim(),
  }
}

/**
 * Single-select picker over the employees API. Searching and paging are
 * server-side; nothing is filtered locally.
 */
export function LeaveEmployeePicker({
  value,
  onChange,
  disabled = false,
  labelledBy,
  invalid = false,
}: LeaveEmployeePickerProps) {
  const { t } = useTranslation()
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

  const employees = useEmployeesPage({
    page,
    size,
    search: search || undefined,
  })

  const columns: DataTableColumn<Employee>[] = [
    {
      id: 'employeeName',
      header: t('leaves.employeeName'),
      cell: (employee) => {
        const selected = value?.employeeId === employee.id
        return (
          <button
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            className={cn(
              'flex w-full items-center gap-2 rounded-sm text-start focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50',
              selected && 'font-medium',
            )}
            onClick={() => onChange(toOption(employee))}
          >
            <Check
              aria-hidden
              className={cn('size-4 shrink-0', !selected && 'invisible')}
            />
            <bdi>{toOption(employee).employeeName}</bdi>
          </button>
        )
      },
    },
    {
      id: 'employeeNumber',
      header: t('employees.employeeNumber'),
      cell: (employee) => <bdi dir="ltr">{employee.employeeNumber}</bdi>,
      className: 'whitespace-nowrap',
    },
  ]

  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      aria-invalid={invalid || undefined}
      className="flex flex-col gap-3"
    >
      {value && (
        <p className="flex flex-wrap items-center gap-2 rounded-lg bg-accent px-3 py-2">
          <bdi className="font-medium">{value.employeeName}</bdi>
          <bdi dir="ltr" className="text-muted-foreground">
            {value.employeeNumber}
          </bdi>
        </p>
      )}

      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground"
        />
        <Input
          type="search"
          value={searchInput}
          disabled={disabled}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={t('employees.searchByNamePlaceholder')}
          aria-label={t('employees.searchByNamePlaceholder')}
          autoComplete="off"
          className="ps-8"
        />
      </div>

      <DataTable
        columns={columns}
        rows={employees.data?.content}
        getRowKey={(employee) => employee.id}
        caption={t('leaves.employee')}
        isLoading={employees.isPending}
        isRefreshing={employees.isFetching && !employees.isPending}
        errorMessage={
          employees.isError ? t(getErrorMessageKey(employees.error)) : undefined
        }
        retryLabel={t('actions.retry')}
        onRetry={() => void employees.refetch()}
        emptyMessage={t(search ? 'common.noResults' : 'common.noData')}
        skeletonRows={size > 5 ? 5 : size}
      />

      {employees.data && employees.data.totalElements > 0 && (
        <PaginationBar
          page={employees.data.page}
          size={employees.data.size}
          totalElements={employees.data.totalElements}
          totalPages={employees.data.totalPages}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          disabled={employees.isFetching || disabled}
          onPageChange={setPage}
          // Changing the page size returns to the first page; selection is kept.
          onPageSizeChange={(next) => {
            setSize(next)
            setPage(0)
          }}
        />
      )}
    </div>
  )
}
