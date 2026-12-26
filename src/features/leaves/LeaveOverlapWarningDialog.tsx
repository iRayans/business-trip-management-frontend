import { LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { formatDate } from '@/lib/format'
import { OVERTIME_MONTHS } from '@/features/overtime/overtime-periods'
import { countLeaveDays } from '@/features/leaves/leave-dates'
import type { EmployeeLeave } from '@/features/leaves/leave-types'

export interface LeaveWarning {
  /** Existing leaves of the employee that overlap the requested dates. */
  overlaps: EmployeeLeave[]
  /** Months with registered overtime, as `YYYY-MM-DD` dates (first of the month). */
  overtimeMonths: string[]
}

interface LeaveOverlapWarningDialogProps {
  /** The warnings to show; the dialog is closed when null. */
  warning: LeaveWarning | null
  /** True while the leave is being saved after "continue". */
  isSaving: boolean
  onCancel: () => void
  onContinue: () => void
}

/** One existing leave: type and length, then its dates. */
function LeaveItem({ leave }: { leave: EmployeeLeave }) {
  const { t } = useTranslation()
  return (
    <li className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2 text-sm">
      <span className="font-medium">
        {t(`leaves.leaveTypes.${leave.leaveType}`)}
        <span className="ms-2 font-normal text-muted-foreground">
          {t('common.day', {
            count: countLeaveDays(leave.startDate, leave.endDate),
          })}
        </span>
      </span>
      <span className="flex flex-wrap gap-x-4 gap-y-1">
        <span>
          {t('leaves.startDate')}:{' '}
          <bdi dir="ltr">{formatDate(leave.startDate)}</bdi>
        </span>
        <span>
          {t('leaves.endDate')}:{' '}
          <bdi dir="ltr">{formatDate(leave.endDate)}</bdi>
        </span>
      </span>
    </li>
  )
}

/**
 * Warns about overlapping leaves and/or overtime months; saving anyway is the
 * administrator's choice. Overtime is monthly, so only months are listed.
 */
export function LeaveOverlapWarningDialog({
  warning,
  isSaving,
  onCancel,
  onContinue,
}: LeaveOverlapWarningDialogProps) {
  const { t } = useTranslation()

  const monthLabel = (date: string) => {
    const month = OVERTIME_MONTHS.find(
      (value) => value === Number(date.slice(5, 7)),
    )
    return month === undefined
      ? date
      : `${t(`overtime.months.${month}`)} ${date.slice(0, 4)}`
  }

  const hasOverlaps = (warning?.overlaps.length ?? 0) > 0
  const hasOvertime = (warning?.overtimeMonths.length ?? 0) > 0

  const overlapMessage = t('leaves.overlapWarning')
  const overtimeMessage = t('leaves.overtimeConflictWarning')

  // The first section's message is the dialog description.
  const descriptionMessage = hasOverlaps ? overlapMessage : overtimeMessage

  return (
    <AlertDialog
      open={warning !== null}
      onOpenChange={(open) => {
        if (!open && !isSaving) onCancel()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('leaves.warningTitle')}</AlertDialogTitle>
          <AlertDialogDescription>{descriptionMessage}</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex max-h-[60dvh] flex-col gap-4 overflow-y-auto">
          {hasOverlaps && (
            <ul className="flex flex-col gap-2">
              {warning?.overlaps.map((leave) => (
                <LeaveItem key={leave.id} leave={leave} />
              ))}
            </ul>
          )}

          {hasOvertime && (
            <section className="flex flex-col gap-2">
              {hasOverlaps && (
                <p className="text-sm text-muted-foreground">
                  {overtimeMessage}
                </p>
              )}
              <ul className="flex flex-wrap gap-2">
                {warning?.overtimeMonths.map((date) => (
                  <li
                    key={date}
                    className="rounded-lg border border-border px-3 py-1 text-sm"
                  >
                    {monthLabel(date)}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel variant="secondary" disabled={isSaving}>
            {t('actions.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isSaving}
            onClick={(event) => {
              // Stay open until the save finishes; a pending save disables the button.
              event.preventDefault()
              if (!isSaving) onContinue()
            }}
          >
            {isSaving ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden />
                {t('common.saving')}
              </>
            ) : (
              t('leaves.continueSaving')
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
