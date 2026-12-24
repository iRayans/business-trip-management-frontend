import { FilterX, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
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
import { CreateTripDialog } from '@/features/trips/CreateTripDialog'
import { EditTripDialog } from '@/features/trips/EditTripDialog'
import { getTripErrorKey } from '@/features/trips/trip-errors'
import { useTripsPage } from '@/features/trips/trip-queries'
import { useTripPdfExport } from '@/features/trips/use-trip-pdf-export'
import { TRIP_TYPES, type Trip } from '@/features/trips/trip-types'
import { DecisionNumber } from '@/features/trips/DecisionNumber'
import { TripDate } from '@/features/trips/TripDate'
import { TripRowActions } from '@/features/trips/TripRowActions'
import { TripStatusBadge } from '@/features/trips/TripStatusBadge'

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const DEFAULT_PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300
// Radix Select items cannot have an empty value, so "all" gets a sentinel.
const ALL_TYPES = 'ALL'

type SuccessKey = 'trips.createSuccess' | 'trips.updateSuccess'

function parsePositiveInt(value: string | null): number | null {
  return value !== null && /^[1-9][0-9]*$/.test(value) ? Number(value) : null
}

export function TripsPage() {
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

  // The type filter lives in the URL; anything unrecognized means "all".
  const type = TRIP_TYPES.find((value) => value === searchParams.get('type'))

  const trips = useTripsPage({
    page,
    size,
    search: search || undefined,
    type,
  })
  const data = trips.data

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
  const [successKey, setSuccessKey] = useState<SuccessKey | null>(null)
  const pdfExport = useTripPdfExport()
  const { exportPdf, exportingId, isExporting } = pdfExport

  // A changed type returns to the first page; search and page size are kept.
  const updateType = (value: string) => {
    const params = new URLSearchParams(searchParams)
    if (value === ALL_TYPES) params.delete('type')
    else params.set('type', value)
    params.set('page', '1')
    setSearchParams(params)
  }

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams)
    params.delete('search')
    params.delete('type')
    params.set('page', '1')
    setSearchInput('')
    setSearchParams(params)
  }

  const hasFilters = search !== '' || type !== undefined

  const updatePaging = (nextPage: number, nextSize: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage + 1))
    params.set('size', String(nextSize))
    setSearchParams(params)
  }

  // A page past the end (stale link) moves to the last real page.
  // Placeholder data (kept from the previous query) has totals for another page/size.
  const totalPages = trips.isPlaceholderData ? undefined : data?.totalPages
  useEffect(() => {
    if (totalPages !== undefined && totalPages > 0 && page > totalPages - 1) {
      const params = new URLSearchParams(searchParams)
      params.set('page', String(totalPages))
      params.set('size', String(size))
      setSearchParams(params, { replace: true })
    }
  }, [totalPages, page, size, searchParams, setSearchParams])

  const columns = useMemo<DataTableColumn<Trip>[]>(
    () => [
      {
        id: 'name',
        header: t('trips.name'),
        cell: (trip) => (
          <Link
            to={`/trips/${encodeURIComponent(trip.id)}`}
            className="font-medium underline-offset-4 hover:underline focus-visible:underline"
          >
            <bdi>{trip.name}</bdi>
          </Link>
        ),
      },
      {
        id: 'decisionNumber',
        header: t('trips.decisionNumber'),
        cell: (trip) => <DecisionNumber value={trip.decisionNumber} />,
        className: 'whitespace-nowrap',
      },
      {
        id: 'destination',
        header: t('trips.destination'),
        cell: (trip) => <bdi>{trip.destination}</bdi>,
      },
      {
        id: 'type',
        header: t('trips.type'),
        cell: (trip) => t(`tripType.${trip.type}`),
        className: 'whitespace-nowrap',
      },
      {
        id: 'startDate',
        header: t('trips.plannedStartDate'),
        cell: (trip) => <TripDate value={trip.startDate} />,
        className: 'whitespace-nowrap',
      },
      {
        id: 'endDate',
        header: t('trips.plannedEndDate'),
        cell: (trip) => <TripDate value={trip.endDate} />,
        className: 'whitespace-nowrap',
      },
      {
        id: 'status',
        header: t('common.status'),
        cell: (trip) => <TripStatusBadge status={trip.status} />,
      },
      {
        id: 'actions',
        header: t('common.actions'),
        className: 'w-px whitespace-nowrap',
        stopRowClick: true,
        cell: (trip) => (
          <TripRowActions
            trip={trip}
            onEdit={() => setEditingId(trip.id)}
            onExportPdf={() => void exportPdf(trip)}
            isExportingThis={exportingId === trip.id}
            isExporting={isExporting}
          />
        ),
      },
    ],
    [t, exportPdf, exportingId, isExporting],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t('trips.list')}</h2>
          <p className="text-muted-foreground">{t('trips.description')}</p>
        </div>
        <Button
          onClick={() => {
            setSuccessKey(null)
            setCreating(true)
          }}
        >
          <Plus aria-hidden />
          {t('trips.create')}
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

      {pdfExport.error !== null && (
        <Notice
          variant="error"
          onDismiss={pdfExport.clearError}
          dismissLabel={t('actions.close')}
        >
          {t(getTripErrorKey(pdfExport.error, 'export'))}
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
            placeholder={t('trips.searchByNamePlaceholder')}
            aria-label={t('trips.searchByNamePlaceholder')}
            className="ps-8"
          />
        </div>
        <Select value={type ?? ALL_TYPES} onValueChange={updateType}>
          <SelectTrigger
            className="w-full sm:w-40"
            aria-label={t('trips.type')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_TYPES}>{t('common.all')}</SelectItem>
            {TRIP_TYPES.map((value) => (
              <SelectItem key={value} value={value}>
                {t(`tripType.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            <FilterX aria-hidden />
            {t('actions.clearFilters')}
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={data?.content}
        getRowKey={(trip) => trip.id}
        caption={t('trips.list')}
        isLoading={trips.isPending}
        isRefreshing={trips.isFetching && !trips.isPending}
        errorMessage={
          trips.isError ? t(getTripErrorKey(trips.error, 'read')) : undefined
        }
        retryLabel={t('actions.retry')}
        onRetry={() => void trips.refetch()}
        emptyMessage={t(hasFilters ? 'trips.noMatchingResults' : 'trips.empty')}
        skeletonRows={size > 10 ? 10 : size}
        onRowClick={(trip) =>
          void navigate(`/trips/${encodeURIComponent(trip.id)}`)
        }
      />

      {data && data.totalElements > 0 && (
        <PaginationBar
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          disabled={trips.isFetching}
          onPageChange={(next) => updatePaging(next, size)}
          // Changing the page size returns to the first page.
          onPageSizeChange={(next) => updatePaging(0, next)}
        />
      )}

      <CreateTripDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={() => setSuccessKey('trips.createSuccess')}
      />
      <EditTripDialog
        tripId={editingId}
        onClose={() => setEditingId(null)}
        onUpdated={() => setSuccessKey('trips.updateSuccess')}
      />
    </div>
  )
}
