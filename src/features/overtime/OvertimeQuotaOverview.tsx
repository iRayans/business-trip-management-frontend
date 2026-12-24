import { useTranslation } from 'react-i18next'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { Badge } from '@/components/ui/badge'
import { OvertimeQuotaStatCards } from '@/features/overtime/OvertimeQuotaStatCards'
import {
  getAllocatedSeats,
  getMonthAvailability,
} from '@/features/overtime/overtime-quota'
import { OVERTIME_MONTHS } from '@/features/overtime/overtime-periods'
import type {
  OvertimeQuota,
  OvertimeQuotaMonth,
} from '@/features/overtime/overtime-types'
import { formatNumber } from '@/lib/format'

const BADGE_VARIANTS = {
  available: 'success',
  full: 'warning',
  unallocated: 'scheduled',
} as const

/** Read-only view of a configured annual plan: totals and the twelve months. */
export function OvertimeQuotaOverview({ quota }: { quota: OvertimeQuota }) {
  const { t } = useTranslation()

  // Always twelve rows, January first, whatever order the backend used.
  const rows = OVERTIME_MONTHS.map(
    (month): OvertimeQuotaMonth =>
      quota.months.find((entry) => entry.month === month) ?? {
        month,
        allocatedSeats: 0,
        usedSeats: 0,
        remainingSeats: 0,
      },
  )

  const columns: DataTableColumn<OvertimeQuotaMonth>[] = [
    {
      id: 'month',
      header: t('overtime.quota.monthName'),
      cell: (entry) => t(`overtime.months.${entry.month}`),
      className: 'whitespace-nowrap',
    },
    {
      id: 'allocated',
      header: t('overtime.quota.monthAllocated'),
      cell: (entry) => (
        <bdi dir="ltr">{formatNumber(entry.allocatedSeats)}</bdi>
      ),
    },
    {
      id: 'used',
      header: t('overtime.quota.usedSeats'),
      cell: (entry) => <bdi dir="ltr">{formatNumber(entry.usedSeats)}</bdi>,
    },
    {
      id: 'remaining',
      header: t('overtime.quota.monthRemaining'),
      cell: (entry) => {
        const availability = getMonthAvailability(entry)
        const text =
          availability === 'unallocated'
            ? t('overtime.quota.unallocated')
            : t(
                availability === 'available'
                  ? 'overtime.quota.availabilityAvailable'
                  : 'overtime.quota.availabilityFull',
                {
                  remaining: formatNumber(entry.remainingSeats),
                  allocated: formatNumber(entry.allocatedSeats),
                },
              )
        return (
          <div className="flex flex-wrap items-center gap-2">
            <bdi dir="ltr">{formatNumber(entry.remainingSeats)}</bdi>
            {/* The state is text as well as color. */}
            <Badge variant={BADGE_VARIANTS[availability]}>{text}</Badge>
          </div>
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <OvertimeQuotaStatCards
        totalSeats={quota.totalSeats}
        allocatedSeats={getAllocatedSeats(quota)}
        unallocatedSeats={quota.unallocatedSeats}
        usedSeats={quota.usedSeats}
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(entry) => String(entry.month)}
        caption={t('overtime.tabs.plan')}
        isLoading={false}
        retryLabel={t('actions.retry')}
        onRetry={() => undefined}
        emptyMessage={t('common.noData')}
        skeletonRows={OVERTIME_MONTHS.length}
      />
    </div>
  )
}
