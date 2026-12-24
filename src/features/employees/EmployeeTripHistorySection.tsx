import { Eye } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { PaginationBar } from '@/components/shared/PaginationBar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getEmployeeErrorKey } from '@/features/employees/employee-errors'
import { useEmployeeTrips } from '@/features/employees/employee-queries'
import type { Trip } from '@/features/trips/trip-types'
import { DecisionNumber } from '@/features/trips/DecisionNumber'
import { TripDate } from '@/features/trips/TripDate'
import { TripStatusBadge } from '@/features/trips/TripStatusBadge'

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const DEFAULT_PAGE_SIZE = 10

function parsePositiveInt(value: string | null): number | null {
  return value !== null && /^[1-9][0-9]*$/.test(value) ? Number(value) : null
}

/**
 * Every trip the employee is assigned to, whatever its status. The list is
 * server-paginated and the page state lives in the URL (one-based there,
 * zero-based for the API). The endpoint offers no filters, so none are shown.
 */
export function EmployeeTripHistorySection({
  employeeId,
}: {
  employeeId: string
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const [searchParams, setSearchParams] = useSearchParams()

  const requestedPage = parsePositiveInt(searchParams.get('page')) ?? 1
  const requestedSize = parsePositiveInt(searchParams.get('size'))
  const size =
    PAGE_SIZE_OPTIONS.find((option) => option === requestedSize) ??
    DEFAULT_PAGE_SIZE
  const page = requestedPage - 1

  const history = useEmployeeTrips(employeeId, { page, size })
  const data = history.data

  const updatePaging = (nextPage: number, nextSize: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage + 1))
    params.set('size', String(nextSize))
    setSearchParams(params)
  }

  // A page past the end (stale link) moves to the last real page.
  // Placeholder data (kept from the previous query) has totals for another page/size.
  const totalPages = history.isPlaceholderData ? undefined : data?.totalPages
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
        id: 'status',
        header: t('common.status'),
        cell: (trip) => <TripStatusBadge status={trip.status} />,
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
        id: 'actualStartDate',
        header: t('trips.actualStartDate'),
        cell: (trip) => <TripDate value={trip.actualStartDate} />,
        className: 'whitespace-nowrap',
      },
      {
        id: 'actualEndDate',
        header: t('trips.actualEndDate'),
        cell: (trip) => <TripDate value={trip.actualEndDate} />,
        className: 'whitespace-nowrap',
      },
      {
        id: 'actions',
        header: t('common.actions'),
        className: 'w-px whitespace-nowrap',
        stopRowClick: true,
        cell: (trip) => (
          <Button variant="ghost" size="sm" asChild>
            <Link to={`/trips/${encodeURIComponent(trip.id)}`}>
              <Eye aria-hidden />
              {t('actions.viewDetails')}
            </Link>
          </Button>
        ),
      },
    ],
    [t],
  )

  return (
    <Card aria-labelledby="employee-history-title">
      <CardHeader>
        <CardTitle id="employee-history-title">
          {t('employees.history')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <DataTable
          columns={columns}
          rows={data?.content}
          getRowKey={(trip) => trip.id}
          caption={t('employees.history')}
          isLoading={history.isPending}
          isRefreshing={history.isFetching && !history.isPending}
          errorMessage={
            history.isError ? t(getEmployeeErrorKey(history.error)) : undefined
          }
          retryLabel={t('actions.retry')}
          onRetry={() => void history.refetch()}
          emptyMessage={t('employees.noHistory')}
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
            disabled={history.isFetching}
            onPageChange={(next) => updatePaging(next, size)}
            // Changing the page size returns to the first page.
            onPageSizeChange={(next) => updatePaging(0, next)}
          />
        )}
      </CardContent>
    </Card>
  )
}
