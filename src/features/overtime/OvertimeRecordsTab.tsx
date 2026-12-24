import {
  FileDown,
  FilterX,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { IconActionButton } from '@/components/shared/IconActionButton'
import { Notice } from '@/components/shared/Notice'
import { PaginationBar } from '@/components/shared/PaginationBar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { saveBlob } from '@/lib/download'
import { DeleteOvertimeDialog } from '@/features/overtime/DeleteOvertimeDialog'
import { getOvertimeErrorKey } from '@/features/overtime/overtime-errors'
import {
  getCurrentPeriod,
  getYearOptions,
  OVERTIME_MONTHS,
  parseYearParam,
} from '@/features/overtime/overtime-periods'
import { exportOvertimePdf } from '@/features/overtime/overtime-api'
import { useOvertimePage } from '@/features/overtime/overtime-queries'
import type { OvertimeRecord } from '@/features/overtime/overtime-types'
import {
  OvertimeDialog,
  type OvertimeDialogTarget,
} from '@/features/overtime/OvertimeDialog'

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const DEFAULT_PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300
const EXPORT_FILENAME = 'overtime.pdf'
// Radix Select items cannot have an empty value, so "all" gets a sentinel.
const ALL = 'ALL'
// URL value of the year filter meaning "all years" (no value means the current year).
const ALL_YEARS_PARAM = 'all'

type SuccessKey =
  'overtime.createSuccess' | 'overtime.updateSuccess' | 'overtime.deleteSuccess'

function parsePositiveInt(value: string | null): number | null {
  return value !== null && /^[1-9][0-9]*$/.test(value) ? Number(value) : null
}

export function OvertimeRecordsTab() {
  const { t } = useTranslation()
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

  // Month and year filters live in the URL. A missing or unrecognized month
  // means "all months". The year defaults to the current year; "all years" is
  // the explicit value `all`.
  const requestedMonth = parsePositiveInt(searchParams.get('month'))
  const month = OVERTIME_MONTHS.find((value) => value === requestedMonth)
  const [currentYear] = useState(() => getCurrentPeriod().year)
  const yearParam = searchParams.get('year')
  const year =
    yearParam === ALL_YEARS_PARAM
      ? undefined
      : (parseYearParam(yearParam) ?? currentYear)

  const overtime = useOvertimePage({
    page,
    size,
    search: search || undefined,
    year,
    month,
  })
  const data = overtime.data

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

  const [dialogTarget, setDialogTarget] = useState<OvertimeDialogTarget | null>(
    null,
  )
  const [deleting, setDeleting] = useState<OvertimeRecord | null>(null)
  const [successKey, setSuccessKey] = useState<SuccessKey | null>(null)

  // Export is a one-off action, not cached server state. The ref blocks a
  // second click before the disabled state has rendered.
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<unknown>(null)
  const exportInFlight = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // Exports every record matching the applied filters, across all pages.
  const handleExport = async () => {
    if (exportInFlight.current) return
    exportInFlight.current = true
    setExporting(true)
    setExportError(null)
    try {
      const blob = await exportOvertimePdf({
        search: search || undefined,
        year,
        month,
      })
      saveBlob(blob, EXPORT_FILENAME)
    } catch (error) {
      if (mounted.current) setExportError(error)
    } finally {
      exportInFlight.current = false
      if (mounted.current) setExporting(false)
    }
  }

  // A changed filter returns to the first page; search and page size are kept.
  const updateFilter = (name: 'month' | 'year', value: string) => {
    const params = new URLSearchParams(searchParams)
    if (name === 'year') {
      // The current year is the default, so it needs no URL parameter.
      if (value === ALL) params.set('year', ALL_YEARS_PARAM)
      else if (value === String(currentYear)) params.delete('year')
      else params.set('year', value)
    } else if (value === ALL) {
      params.delete(name)
    } else {
      params.set(name, value)
    }
    params.set('page', '1')
    setSearchParams(params)
  }

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams)
    params.delete('search')
    params.delete('month')
    params.delete('year')
    params.set('page', '1')
    setSearchInput('')
    setSearchParams(params)
  }

  // "Clear" returns to the defaults (current year); it is offered only when something differs.
  const hasFilters =
    search !== '' || month !== undefined || year !== currentYear
  // Any year or other filter narrows the list, so an empty result is "no match".
  const isNarrowed = search !== '' || month !== undefined || year !== undefined

  const updatePaging = (nextPage: number, nextSize: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage + 1))
    params.set('size', String(nextSize))
    setSearchParams(params)
  }

  // A page past the end (stale link) moves to the last real page.
  // Placeholder data (kept from the previous query) has totals for another page/size.
  const totalPages = overtime.isPlaceholderData ? undefined : data?.totalPages
  useEffect(() => {
    if (totalPages !== undefined && totalPages > 0 && page > totalPages - 1) {
      const params = new URLSearchParams(searchParams)
      params.set('page', String(totalPages))
      params.set('size', String(size))
      setSearchParams(params, { replace: true })
    }
  }, [totalPages, page, size, searchParams, setSearchParams])

  const columns: DataTableColumn<OvertimeRecord>[] = [
    {
      id: 'employeeNumber',
      header: t('employees.employeeNumber'),
      cell: (record) => <bdi dir="ltr">{record.employeeNumber}</bdi>,
      className: 'whitespace-nowrap',
    },
    {
      id: 'employeeName',
      header: t('overtime.employeeName'),
      cell: (record) => <bdi>{record.employeeName}</bdi>,
    },
    {
      id: 'month',
      header: t('overtime.month'),
      cell: (record) => t(`overtime.months.${record.month}`),
      className: 'whitespace-nowrap',
    },
    {
      id: 'year',
      header: t('common.year'),
      cell: (record) => <bdi dir="ltr">{String(record.year)}</bdi>,
      className: 'whitespace-nowrap',
    },
    {
      id: 'actions',
      header: t('common.actions'),
      className: 'w-px whitespace-nowrap',
      cell: (record) => (
        <div className="flex items-center gap-1">
          <IconActionButton
            icon={Pencil}
            label={t('actions.edit')}
            onClick={() => {
              setSuccessKey(null)
              setDialogTarget({ id: record.id })
            }}
          />
          <IconActionButton
            icon={Trash2}
            label={t('actions.delete')}
            onClick={() => {
              setSuccessKey(null)
              setDeleting(record)
            }}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={exporting}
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
          <Button
            onClick={() => {
              setSuccessKey(null)
              setDialogTarget({ id: null })
            }}
          >
            <Plus aria-hidden />
            {t('overtime.add')}
          </Button>
        </div>
      </div>

      {exportError !== null && (
        <Notice
          variant="error"
          onDismiss={() => setExportError(null)}
          dismissLabel={t('actions.close')}
        >
          {t(getOvertimeErrorKey(exportError))}
        </Notice>
      )}

      {successKey && (
        <Notice
          variant="success"
          onDismiss={() => setSuccessKey(null)}
          dismissLabel={t('actions.close')}
        >
          {t(successKey)}
        </Notice>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:max-w-sm sm:flex-1">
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
        <Select
          value={month === undefined ? ALL : String(month)}
          onValueChange={(value) => updateFilter('month', value)}
        >
          <SelectTrigger
            className="w-full sm:w-40"
            aria-label={t('overtime.month')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('overtime.allMonths')}</SelectItem>
            {OVERTIME_MONTHS.map((value) => (
              <SelectItem key={value} value={String(value)}>
                {t(`overtime.months.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={year === undefined ? ALL : String(year)}
          onValueChange={(value) => updateFilter('year', value)}
        >
          <SelectTrigger
            className="w-full sm:w-40"
            aria-label={t('common.year')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('overtime.allYears')}</SelectItem>
            {getYearOptions(currentYear, year).map((value) => (
              <SelectItem key={value} value={String(value)}>
                {String(value)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            <FilterX aria-hidden />
            {t('overtime.clearFilters')}
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={data?.content}
        getRowKey={(record) => record.id}
        caption={t('overtime.title')}
        isLoading={overtime.isPending}
        isRefreshing={overtime.isFetching && !overtime.isPending}
        errorMessage={
          overtime.isError ? t(getOvertimeErrorKey(overtime.error)) : undefined
        }
        retryLabel={t('actions.retry')}
        onRetry={() => void overtime.refetch()}
        emptyMessage={t(
          isNarrowed ? 'overtime.noMatchingResults' : 'overtime.empty',
        )}
        skeletonRows={size > 10 ? 10 : size}
      />

      {data && data.totalElements > 0 && (
        <PaginationBar
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          disabled={overtime.isFetching}
          onPageChange={(next) => updatePaging(next, size)}
          // Changing the page size returns to the first page.
          onPageSizeChange={(next) => updatePaging(0, next)}
        />
      )}

      <OvertimeDialog
        target={dialogTarget}
        onClose={() => setDialogTarget(null)}
        onSaved={(created) =>
          setSuccessKey(
            created ? 'overtime.createSuccess' : 'overtime.updateSuccess',
          )
        }
      />
      <DeleteOvertimeDialog
        record={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => setSuccessKey('overtime.deleteSuccess')}
      />
    </div>
  )
}
