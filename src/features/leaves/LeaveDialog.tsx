import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessageKey } from '@/lib/api-error'
import { getLeaveEmployeeName } from '@/features/leaves/leave-dates'
import { EMPTY_LEAVE_FORM } from '@/features/leaves/leave-form-schema'
import { useLatestLeave, useSaveLeave } from '@/features/leaves/leave-queries'
import type { EmployeeLeaveRequest } from '@/features/leaves/leave-types'
import { LeaveForm } from '@/features/leaves/LeaveForm'

/** `id` is the leave being edited, or null when adding a new one. */
export interface LeaveDialogTarget {
  id: string | null
}

interface LeaveDialogProps {
  /** The dialog is closed when null. */
  target: LeaveDialogTarget | null
  onClose: () => void
  onSaved: (created: boolean) => void
}

/** One dialog for both adding and editing a leave. */
export function LeaveDialog({ target, onClose, onSaved }: LeaveDialogProps) {
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {target !== null && (
        // Mounted only while open, so every use starts fresh (and edits from a fresh fetch).
        <LeaveDialogContent
          leaveId={target.id}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  )
}

function LeaveDialogContent({
  leaveId,
  onClose,
  onSaved,
}: {
  leaveId: string | null
  onClose: () => void
  onSaved: (created: boolean) => void
}) {
  const { t } = useTranslation()
  const save = useSaveLeave(leaveId)

  const submit = async (request: EmployeeLeaveRequest) => {
    await save.mutateAsync(request)
    onSaved(leaveId === null)
    onClose()
  }

  return (
    <DialogContent
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      aria-describedby={undefined}
      onInteractOutside={(event) => save.isPending && event.preventDefault()}
      onEscapeKeyDown={(event) => save.isPending && event.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>
          {t(leaveId === null ? 'leaves.add' : 'leaves.edit')}
        </DialogTitle>
      </DialogHeader>

      {leaveId === null ? (
        <LeaveForm
          mode="create"
          defaultValues={EMPTY_LEAVE_FORM}
          onSubmit={submit}
          onCancel={onClose}
        />
      ) : (
        <EditBody leaveId={leaveId} onSubmit={submit} onClose={onClose} />
      )}
    </DialogContent>
  )
}

function EditBody({
  leaveId,
  onSubmit,
  onClose,
}: {
  leaveId: string
  onSubmit: (request: EmployeeLeaveRequest) => Promise<unknown>
  onClose: () => void
}) {
  const { t } = useTranslation()
  const leave = useLatestLeave(leaveId)

  if (leave.isPending) {
    return (
      <div
        className="flex flex-col gap-4"
        role="status"
        aria-label={t('common.loading')}
      >
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    )
  }

  if (leave.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Notice variant="error" className="w-full">
          {t(getErrorMessageKey(leave.error))}
        </Notice>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void leave.refetch()}>
            {t('actions.retry')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('actions.close')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <LeaveForm
      mode="edit"
      leaveId={leaveId}
      defaultValues={{
        employee: {
          employeeId: leave.data.employeeId,
          employeeNumber: leave.data.employeeNumber,
          employeeName: getLeaveEmployeeName(leave.data),
        },
        leaveType: leave.data.leaveType,
        locationType: leave.data.locationType,
        startDate: leave.data.startDate,
        endDate: leave.data.endDate,
      }}
      onSubmit={onSubmit}
      onCancel={onClose}
    />
  )
}
