import { Check, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PaginationBar } from '@/components/shared/PaginationBar'
import { Input } from '@/components/ui/input'
import { getOvertimeErrorKey } from '@/features/overtime/overtime-errors'
import { useEligibleEmployeesPage } from '@/features/overtime/overtime-queries'
import type { EligibleEmployee } from '@/features/overtime/overtime-types'
import { cn } from '@/lib/utils'

const PAGE_SIZE_OPTIONS = [5, 10, 20] as const
const DEFAULT_PAGE_SIZE = 5
const SEARCH_DEBOUNCE_MS = 300

interface EmployeePickerProps {
  /** The whole selected row, so it stays visible while the list is searched. */
  value: EligibleEmployee | undefined
  onChange: (employee: EligibleEmployee) => void
  disabled?: boolean
  /** Labels the search box; the field label is attached by the caller. */
  labelledBy: string
  invalid?: boolean
}

/**
 * Single-select picker over the backend's eligible (civilian) employees.
 * Searching and paging are server-side; nothing is filtered locally.
 */
export function EmployeePicker({
  value,
  onChange,
  disabled = false,
  labelledBy,
  invalid = false,
}: EmployeePickerProps) {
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

  const employees = useEligibleEmployeesPage({
    page,
    size,
    search: search || undefined,
  })

  const columns: DataTableColumn<EligibleEmployee>[] = [
    {
      id: 'employeeName',
      header: t('overtime.employeeName'),
      cell: (employee) => {
        const selected = value?.employeeId === employee.employeeId
        return (
          <button
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            className={cn(
              'flex w-full items-center gap-2 rounded-sm text-start focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50',
              selected && 'font-medium',
            )}
            onClick={() => onChange(employee)}
          >
            <Check
              aria-hidden
              className={cn('size-4 shrink-0', !selected && 'invisible')}
            />
            <bdi>{employee.employeeName}</bdi>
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
        getRowKey={(employee) => employee.employeeId}
        caption={t('overtime.employee')}
        isLoading={employees.isPending}
        isRefreshing={employees.isFetching && !employees.isPending}
        errorMessage={
          employees.isError
            ? t(getOvertimeErrorKey(employees.error))
            : undefined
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
