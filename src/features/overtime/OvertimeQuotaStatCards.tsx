import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface OvertimeQuotaStatCardsProps {
  totalSeats: number
  allocatedSeats: number
  unallocatedSeats: number
  usedSeats: number
  /** False while a plan is being created: nothing can be used yet, so the card is hidden. */
  showUsedSeats?: boolean
}

function StatCard({
  label,
  value,
  negative = false,
}: {
  label: string
  value: number
  negative?: boolean
}) {
  return (
    <Card
      size="sm"
      className={cn(
        negative &&
          'border-transparent bg-destructive-surface text-destructive',
      )}
    >
      <CardContent className="flex flex-col gap-1">
        <dt
          className={cn(
            'text-xs',
            negative ? 'opacity-80' : 'text-muted-foreground',
          )}
        >
          {label}
        </dt>
        <dd className="text-2xl font-semibold">
          <bdi dir="ltr">{formatNumber(value)}</bdi>
        </dd>
      </CardContent>
    </Card>
  )
}

/** The plan totals. A negative unallocated count (over-allocation) is shown as it is. */
export function OvertimeQuotaStatCards({
  totalSeats,
  allocatedSeats,
  unallocatedSeats,
  usedSeats,
  showUsedSeats = true,
}: OvertimeQuotaStatCardsProps) {
  const { t } = useTranslation()
  return (
    <dl
      className={cn(
        'grid gap-3',
        showUsedSeats ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-3',
      )}
    >
      <StatCard label={t('overtime.quota.totalSeats')} value={totalSeats} />
      <StatCard
        label={t('overtime.quota.allocatedSeats')}
        value={allocatedSeats}
      />
      <StatCard
        label={t('overtime.quota.unallocatedSeats')}
        value={unallocatedSeats}
        negative={unallocatedSeats < 0}
      />
      {showUsedSeats && (
        <StatCard label={t('overtime.quota.usedSeats')} value={usedSeats} />
      )}
    </dl>
  )
}
