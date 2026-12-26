import type { ReactNode } from 'react'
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
import { formatDate } from '@/lib/format'
import {
  countLeaveDays,
  getLeaveEmployeeName,
} from '@/features/leaves/leave-dates'
import { useLatestLeave } from '@/features/leaves/leave-queries'

interface LeaveDetailsDialogProps {
  /** The leave to show; the dialog is closed when null. */
  leaveId: string | null
  onClose: () => void
}

/** Read-only view of one leave, loaded fresh from the backend. */
export function LeaveDetailsDialog({
  leaveId,
  onClose,
}: LeaveDetailsDialogProps) {
  return (
    <Dialog
      open={leaveId !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {leaveId !== null && (
        <DetailsContent leaveId={leaveId} onClose={onClose} />
      )}
    </Dialog>
  )
}

function DetailsContent({
  leaveId,
  onClose,
}: {
  leaveId: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const leave = useLatestLeave(leaveId)

  let body
  if (leave.isPending) {
    body = (
      <div
        className="flex flex-col gap-3"
        role="status"
        aria-label={t('common.loading')}
      >
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    )
  } else if (leave.isError) {
    body = (
      <div className="flex flex-col items-start gap-3">
        <Notice variant="error" className="w-full">
          {t(getErrorMessageKey(leave.error))}
        </Notice>
        <Button variant="outline" onClick={() => void leave.refetch()}>
          {t('actions.retry')}
        </Button>
      </div>
    )
  } else {
    const { data } = leave
    const rows: { label: string; value: ReactNode }[] = [
      {
        label: t('leaves.employeeName'),
        value: <bdi>{getLeaveEmployeeName(data)}</bdi>,
      },
      {
        label: t('employees.employeeNumber'),
        value: <bdi dir="ltr">{data.employeeNumber}</bdi>,
      },
      {
        label: t('leaves.leaveType'),
        value: t(`leaves.leaveTypes.${data.leaveType}`),
      },
      {
        label: t('leaves.locationType'),
        value: t(`leaves.locationTypes.${data.locationType}`),
      },
      {
        label: t('leaves.startDate'),
        value: <bdi dir="ltr">{formatDate(data.startDate)}</bdi>,
      },
      {
        label: t('leaves.endDate'),
        value: <bdi dir="ltr">{formatDate(data.endDate)}</bdi>,
      },
      {
        label: t('leaves.days'),
        value: t('common.day', {
          count: countLeaveDays(data.startDate, data.endDate),
        }),
      },
    ]
    body = (
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <DialogContent
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
      aria-describedby={undefined}
    >
      <DialogHeader>
        <DialogTitle>{t('leaves.details')}</DialogTitle>
      </DialogHeader>
      {body}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('actions.close')}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
