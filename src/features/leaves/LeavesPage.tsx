import { Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { IconActionButton } from '@/components/shared/IconActionButton'
import { Notice } from '@/components/shared/Notice'
import { PaginationBar } from '@/components/shared/PaginationBar'
import { Button } from '@/components/ui/button'
import { getErrorMessageKey } from '@/lib/api-error'
import { formatDate } from '@/lib/format'
import { DeleteLeaveDialog } from '@/features/leaves/DeleteLeaveDialog'
import {
  countLeaveDays,
  getLeaveEmployeeName,
} from '@/features/leaves/leave-dates'
import { useLeavesPage } from '@/features/leaves/leave-queries'
import type { EmployeeLeave } from '@/features/leaves/leave-types'
import { LeaveDetailsDialog } from '@/features/leaves/LeaveDetailsDialog'
import { LeaveStatisticsCards } from '@/features/leaves/LeaveStatisticsCards'
import {
  LeaveDialog,
  type LeaveDialogTarget,
} from '@/features/leaves/LeaveDialog'

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const DEFAULT_PAGE_SIZE = 10

type SuccessKey =
  'leaves.createSuccess' | 'leaves.updateSuccess' | 'leaves.deleteSuccess'

function parsePositiveInt(value: string | null): number | null {
  return value !== null && /^[1-9][0-9]*$/.test(value) ? Number(value) : null
}

export function LeavesPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()

  // The URL holds a one-based page number; the API is zero-based.
  const requestedPage = parsePositiveInt(searchParams.get('page')) ?? 1
  const requestedSize = parsePositiveInt(searchParams.get('size'))
  const size =
    PAGE_SIZE_OPTIONS.find((option) => option === requestedSize) ??
    DEFAULT_PAGE_SIZE
  const page = requestedPage - 1

  const leaves = useLeavesPage({ page, size })
  const data = leaves.data

  const [dialogTarget, setDialogTarget] = useState<LeaveDialogTarget | null>(
    null,
  )
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<EmployeeLeave | null>(null)
  const [successKey, setSuccessKey] = useState<SuccessKey | null>(null)

  const updatePaging = (nextPage: number, nextSize: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage + 1))
    params.set('size', String(nextSize))
    setSearchParams(params)
  }

  // A page past the end (stale link, or the last row was just deleted) moves
  // to the last real page. Placeholder data has totals for another page/size.
  const totalPages = leaves.isPlaceholderData ? undefined : data?.totalPages
  useEffect(() => {
    if (totalPages !== undefined && totalPages > 0 && page > totalPages - 1) {
      const params = new URLSearchParams(searchParams)
      params.set('page', String(totalPages))
      params.set('size', String(size))
      setSearchParams(params, { replace: true })
    }
  }, [totalPages, page, size, searchParams, setSearchParams])

  const columns: DataTableColumn<EmployeeLeave>[] = [
    {
      id: 'employeeNumber',
      header: t('employees.employeeNumber'),
      cell: (leave) => <bdi dir="ltr">{leave.employeeNumber}</bdi>,
      className: 'whitespace-nowrap',
    },
    {
      id: 'employeeName',
      header: t('leaves.employeeName'),
      cell: (leave) => <bdi>{getLeaveEmployeeName(leave)}</bdi>,
    },
    {
      id: 'leaveType',
      header: t('leaves.leaveType'),
      cell: (leave) => t(`leaves.leaveTypes.${leave.leaveType}`),
      className: 'whitespace-nowrap',
    },
    {
      id: 'locationType',
      header: t('leaves.locationType'),
      cell: (leave) => t(`leaves.locationTypes.${leave.locationType}`),
      className: 'whitespace-nowrap',
    },
    {
      id: 'startDate',
      header: t('leaves.startDate'),
      cell: (leave) => <bdi dir="ltr">{formatDate(leave.startDate)}</bdi>,
      className: 'whitespace-nowrap',
    },
    {
      id: 'endDate',
      header: t('leaves.endDate'),
      cell: (leave) => <bdi dir="ltr">{formatDate(leave.endDate)}</bdi>,
      className: 'whitespace-nowrap',
    },
    {
      id: 'days',
      header: t('leaves.days'),
      cell: (leave) =>
        t('common.day', {
          count: countLeaveDays(leave.startDate, leave.endDate),
        }),
      className: 'whitespace-nowrap',
    },
    {
      id: 'actions',
      header: t('common.actions'),
      className: 'w-px whitespace-nowrap',
      stopRowClick: true,
      cell: (leave) => (
        <div className="flex items-center gap-1">
          <IconActionButton
            icon={Eye}
            label={t('actions.view')}
            onClick={() => setViewingId(leave.id)}
          />
          <IconActionButton
            icon={Pencil}
            label={t('actions.edit')}
            onClick={() => {
              setSuccessKey(null)
              setDialogTarget({ id: leave.id })
            }}
          />
          <IconActionButton
            icon={Trash2}
            label={t('actions.delete')}
            onClick={() => {
              setSuccessKey(null)
              setDeleting(leave)
            }}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t('leaves.title')}</h2>
          <p className="text-muted-foreground">{t('leaves.description')}</p>
        </div>
        <Button
          onClick={() => {
            setSuccessKey(null)
            setDialogTarget({ id: null })
          }}
        >
          <Plus aria-hidden />
          {t('leaves.add')}
        </Button>
      </div>

      <LeaveStatisticsCards />

      {successKey && (
        <Notice
          variant="success"
          onDismiss={() => setSuccessKey(null)}
          dismissLabel={t('actions.close')}
        >
          {t(successKey)}
        </Notice>
      )}

      <DataTable
        columns={columns}
        rows={data?.content}
        getRowKey={(leave) => leave.id}
        caption={t('leaves.title')}
        isLoading={leaves.isPending}
        isRefreshing={leaves.isFetching && !leaves.isPending}
        errorMessage={
          leaves.isError ? t(getErrorMessageKey(leaves.error)) : undefined
        }
        retryLabel={t('actions.retry')}
        onRetry={() => void leaves.refetch()}
        emptyMessage={t('leaves.empty')}
        skeletonRows={size > 10 ? 10 : size}
        onRowClick={(leave) => setViewingId(leave.id)}
      />

      {data && data.totalElements > 0 && (
        <PaginationBar
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          disabled={leaves.isFetching}
          onPageChange={(next) => updatePaging(next, size)}
          // Changing the page size returns to the first page.
          onPageSizeChange={(next) => updatePaging(0, next)}
        />
      )}

      <LeaveDialog
        target={dialogTarget}
        onClose={() => setDialogTarget(null)}
        onSaved={(created) =>
          setSuccessKey(
            created ? 'leaves.createSuccess' : 'leaves.updateSuccess',
          )
        }
      />
      <LeaveDetailsDialog
        leaveId={viewingId}
        onClose={() => setViewingId(null)}
      />
      <DeleteLeaveDialog
        leave={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => setSuccessKey('leaves.deleteSuccess')}
      />
    </div>
  )
}
