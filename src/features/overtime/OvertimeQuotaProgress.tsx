import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface OvertimeQuotaProgressProps {
  totalSeats: number
  allocatedSeats: number
}

/** Slim bar showing how much of the annual quota is allocated: primary, green when full, red when over. */
export function OvertimeQuotaProgress({
  totalSeats,
  allocatedSeats,
}: OvertimeQuotaProgressProps) {
  const { t } = useTranslation()
  const descriptionId = useId()

  // A zero quota has no meaningful percentage, so it reads as 0% (never a division by zero).
  const percent =
    totalSeats > 0 ? Math.floor((allocatedSeats / totalSeats) * 100) : 0
  const over = allocatedSeats > totalSeats
  const full = !over && totalSeats > 0 && allocatedSeats === totalSeats
  const barPercent = over ? 100 : percent

  return (
    <div className="flex flex-col gap-1.5">
      <p
        id={descriptionId}
        className={cn(
          'text-sm',
          over ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {t('overtime.quota.progressDescription', {
          allocated: formatNumber(allocatedSeats),
          total: formatNumber(totalSeats),
          percent: formatNumber(percent),
        })}
      </p>
      <div
        role="progressbar"
        aria-labelledby={descriptionId}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percent, 100)}
        className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-150',
            over
              ? 'bg-destructive'
              : full
                ? 'bg-success-foreground'
                : 'bg-primary',
          )}
          style={{ width: `${barPercent}%` }}
        />
      </div>
    </div>
  )
}
