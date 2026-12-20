import { FileDown, LoaderCircle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { Notice } from '@/components/shared/Notice'
import { PaginationBar } from '@/components/shared/PaginationBar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { exportAllowances } from '@/features/allowances/allowance-export-api'
import { useAllowanceOverview } from '@/features/allowances/allowance-overview-queries'
import type { AllowanceOverviewItem } from '@/features/allowances/allowance-overview-types'
import { Days } from '@/features/assignments/AllowancePanel'
import { getErrorMessageKey } from '@/lib/api-error'
import { getTodayInRiyadh } from '@/lib/dates'
import { saveBlob } from '@/lib/download'

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const DEFAULT_PAGE_SIZE = 20
/** How many Gregorian years (current year first) can be selected. */
const SELECTABLE_YEARS = 10

function parsePositiveInt(value: string | null): number | null {
  return value !== null && /^[1-9][0-9]*$/.test(value) ? Number(value) : null
}

/**
 * Remaining days are shown exactly as returned (a negative balance is valid).
 * The only frontend decision is the styling by sign, and a text label
 * accompanies the color so state is never conveyed by color alone.
 */
function RemainingDays({ days }: { days: number }) {
  const { t } = useTranslation()
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Days value={days} />
      {days === 0 && <Badge variant="warning">{t('reports.exhausted')}</Badge>}
      {days < 0 && <Badge variant="destructive">{t('reports.exceeded')}</Badge>}
    </span>
  )
}

/**
 * Annual allowance of every employee (active and inactive) for one Gregorian
 * year. Page and year live in the URL (the page is one-based there, zero-based
 * for the API). It is informational only: nothing is blocked by it.
 */
export function AllowanceOverviewPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()

  const currentYear = useMemo(() => Number(getTodayInRiyadh().slice(0, 4)), [])
  const years = useMemo(
    () =>
      Array.from(
        { length: SELECTABLE_YEARS },
        (_, index) => currentYear - index,
      ),
    [currentYear],
  )

  const requestedYear = parsePositiveInt(searchParams.get('year'))
  const year =
    requestedYear !== null && years.includes(requestedYear)
      ? requestedYear
      : currentYear
  const requestedPage = parsePositiveInt(searchParams.get('page')) ?? 1
  const requestedSize = parsePositiveInt(searchParams.get('size'))
  const size =
    PAGE_SIZE_OPTIONS.find((option) => option === requestedSize) ??
    DEFAULT_PAGE_SIZE
  const page = requestedPage - 1

  const overview = useAllowanceOverview(year, { page, size })
  const data = overview.data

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

  const handleExport = async () => {
    if (exportInFlight.current) return
    exportInFlight.current = true
    setExporting(true)
    setExportError(null)
    try {
      // The selected year is exported for all employees, whatever the page.
      const { blob, filename } = await exportAllowances(year)
      saveBlob(blob, filename)
    } catch (error) {
      if (mounted.current) setExportError(error)
    } finally {
      exportInFlight.current = false
      if (mounted.current) setExporting(false)
    }
  }

  const updateParams = (
    nextYear: number,
    nextPage: number,
    nextSize: number,
  ) => {
    const params = new URLSearchParams(searchParams)
    params.set('year', String(nextYear))
    params.set('page', String(nextPage + 1))
    params.set('size', String(nextSize))
    setSearchParams(params)
  }

  // A page past the end (stale link) moves to the last real page.
  // Placeholder data (kept from the previous query) has totals for another page/size.
  const totalPages = overview.isPlaceholderData ? undefined : data?.totalPages
  useEffect(() => {
    if (totalPages !== undefined && totalPages > 0 && page > totalPages - 1) {
      const params = new URLSearchParams(searchParams)
      params.set('page', String(totalPages))
      setSearchParams(params, { replace: true })
    }
  }, [totalPages, page, searchParams, setSearchParams])

  const columns = useMemo<DataTableColumn<AllowanceOverviewItem>[]>(
    () => [
      {
        id: 'employeeNumber',
        header: t('employees.employeeNumber'),
        cell: (item) => <bdi dir="ltr">{item.employeeNumber}</bdi>,
      },
      {
        id: 'fullName',
        header: t('employees.fullName'),
        cell: (item) => <bdi>{`${item.firstName} ${item.lastName}`}</bdi>,
        className: 'whitespace-nowrap',
      },
      {
        id: 'status',
        header: t('common.status'),
        cell: (item) => (
          <Badge variant={item.isActive ? 'success' : 'scheduled'}>
            {t(
              item.isActive
                ? 'employees.status.active'
                : 'employees.status.inactive',
            )}
          </Badge>
        ),
      },
      {
        id: 'consumedDays',
        header: t('allowance.consumedDays'),
        cell: (item) => <Days value={item.consumedDays} />,
      },
      {
        id: 'remainingDays',
        header: t('allowance.remainingDays'),
        cell: (item) => <RemainingDays days={item.remainingDays} />,
      },
    ],
    [t],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">
            {t('navigation.allowances')}
          </h2>
          <p className="text-muted-foreground">{t('allowance.description')}</p>
          <p className="text-muted-foreground">{t('allowance.limitHint')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor="allowance-overview-year">{t('allowance.year')}</Label>
          <Select
            value={String(year)}
            // Changing the year returns to the first page.
            onValueChange={(value) => updateParams(Number(value), 0, size)}
          >
            <SelectTrigger id="allowance-overview-year" className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {String(option)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
                {t('actions.exportExcel')}
              </>
            )}
          </Button>
        </div>
      </div>

      {exportError !== null && (
        <Notice
          variant="error"
          onDismiss={() => setExportError(null)}
          dismissLabel={t('actions.close')}
        >
          {t(getErrorMessageKey(exportError))}
        </Notice>
      )}

      <DataTable
        columns={columns}
        rows={data?.content}
        getRowKey={(item) => item.employeeId}
        caption={t('allowance.title')}
        isLoading={overview.isPending}
        isRefreshing={overview.isFetching && !overview.isPending}
        errorMessage={
          overview.isError ? t(getErrorMessageKey(overview.error)) : undefined
        }
        retryLabel={t('actions.retry')}
        onRetry={() => void overview.refetch()}
        emptyMessage={t('common.noData')}
        skeletonRows={size > 10 ? 10 : size}
      />

      {data && data.totalElements > 0 && (
        <PaginationBar
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          disabled={overview.isFetching}
          onPageChange={(next) => updateParams(year, next, size)}
          // Changing the page size returns to the first page.
          onPageSizeChange={(next) => updateParams(year, 0, next)}
        />
      )}
    </div>
  )
}
