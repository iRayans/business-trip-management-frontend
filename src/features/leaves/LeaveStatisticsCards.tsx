import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessageKey } from '@/lib/api-error'
import { formatDate, formatNumber } from '@/lib/format'
import {
  getLeaveEmployeeName,
  groupByEmployee,
} from '@/features/leaves/leave-dates'
import { useLeaveStatistics } from '@/features/leaves/leave-queries'
import type {
  LeaveStatisticsPeriodKey,
  OtherEmployeesOnLeave,
} from '@/features/leaves/leave-types'

const PERIOD_KEYS: LeaveStatisticsPeriodKey[] = [
  'currentlyOnLeave',
  'nextWeek',
  'nextMonth',
]

function StatisticsDialog({
  periodKey,
  period,
  onClose,
}: {
  periodKey: LeaveStatisticsPeriodKey | null
  period: OtherEmployeesOnLeave | undefined
  onClose: () => void
}) {
  const { t } = useTranslation()
  return (
    <Dialog
      open={periodKey !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {periodKey !== null && period && (
        <DialogContent
          className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
          aria-describedby={undefined}
        >
          <DialogHeader>
            <DialogTitle>{t(`leaves.statistics.${periodKey}`)}</DialogTitle>
          </DialogHeader>
          {period.leaves.length === 0 ? (
            <p className="text-muted-foreground">
              {t('leaves.statistics.empty')}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {groupByEmployee(period.leaves).map((group) => (
                <li
                  key={group.employee.employeeId}
                  className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2"
                >
                  <span className="flex flex-wrap items-center gap-x-2">
                    <bdi className="font-medium">
                      {getLeaveEmployeeName(group.employee)}
                    </bdi>
                    <bdi dir="ltr" className="text-muted-foreground">
                      {group.employee.employeeNumber}
                    </bdi>
                  </span>
                  <ul className="flex flex-col gap-0.5 text-muted-foreground">
                    {group.leaves.map((leave) => (
                      <li key={leave.id} className="flex flex-wrap gap-x-3">
                        <span>{t(`leaves.leaveTypes.${leave.leaveType}`)}</span>
                        <span>
                          {t(`leaves.locationTypes.${leave.locationType}`)}
                        </span>
                        <span>
                          {t('leaves.startDate')}:{' '}
                          <bdi dir="ltr">{formatDate(leave.startDate)}</bdi>
                        </span>
                        <span>
                          {t('leaves.endDate')}:{' '}
                          <bdi dir="ltr">{formatDate(leave.endDate)}</bdi>
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('actions.close')}
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

/** Three clickable counts of employees on leave; each opens its leave details from the same response. */
export function LeaveStatisticsCards() {
  const { t } = useTranslation()
  const statistics = useLeaveStatistics()
  const [openKey, setOpenKey] = useState<LeaveStatisticsPeriodKey | null>(null)

  if (statistics.isError) {
    return (
      <div className="flex flex-col items-start gap-2">
        <Notice variant="error" className="w-full">
          {t(getErrorMessageKey(statistics.error))}
        </Notice>
        <Button variant="outline" onClick={() => void statistics.refetch()}>
          {t('actions.retry')}
        </Button>
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {PERIOD_KEYS.map((key) => {
          if (!statistics.data) {
            return (
              <div
                key={key}
                role="status"
                aria-label={t('common.loading')}
                className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3"
              >
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-7 w-10" />
              </div>
            )
          }
          return (
            <button
              key={key}
              type="button"
              onClick={() => setOpenKey(key)}
              className="flex cursor-pointer flex-col gap-1 rounded-xl border border-border bg-card p-3 text-start transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="text-xs text-muted-foreground">
                {t(`leaves.statistics.${key}`)}
              </span>
              <span className="text-2xl font-semibold">
                <bdi dir="ltr">
                  {formatNumber(statistics.data[key].employeeCount)}
                </bdi>
              </span>
            </button>
          )
        })}
      </div>
      <StatisticsDialog
        periodKey={openKey}
        period={openKey ? statistics.data?.[openKey] : undefined}
        onClose={() => setOpenKey(null)}
      />
    </>
  )
}
