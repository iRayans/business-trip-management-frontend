import { LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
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
import { getErrorMessageKey } from '@/lib/api-error'
import { getLeaveEmployeeName } from '@/features/leaves/leave-dates'
import { useDeleteLeave } from '@/features/leaves/leave-queries'
import type { EmployeeLeave } from '@/features/leaves/leave-types'

interface DeleteLeaveDialogProps {
  /** The leave to delete; the dialog is closed when null. */
  leave: EmployeeLeave | null
  onClose: () => void
  onDeleted: () => void
}

export function DeleteLeaveDialog({
  leave,
  onClose,
  onDeleted,
}: DeleteLeaveDialogProps) {
  return (
    <AlertDialog
      open={leave !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {leave && (
        <DeleteContent leave={leave} onClose={onClose} onDeleted={onDeleted} />
      )}
    </AlertDialog>
  )
}

function DeleteContent({
  leave,
  onClose,
  onDeleted,
}: {
  leave: EmployeeLeave
  onClose: () => void
  onDeleted: () => void
}) {
  const { t } = useTranslation()
  const mutation = useDeleteLeave()

  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{t('leaves.delete')}</AlertDialogTitle>
        <AlertDialogDescription>
          {t('leaves.deleteConfirmation', {
            name: getLeaveEmployeeName(leave),
          })}
        </AlertDialogDescription>
      </AlertDialogHeader>

      {mutation.isError && (
        <Notice variant="error">{t(getErrorMessageKey(mutation.error))}</Notice>
      )}

      <AlertDialogFooter>
        <AlertDialogCancel variant="secondary" disabled={mutation.isPending}>
          {t('actions.cancel')}
        </AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          disabled={mutation.isPending}
          onClick={(event) => {
            // Keep the dialog open until the server confirms; a pending
            // request disables the button, so it cannot be sent twice.
            event.preventDefault()
            if (mutation.isPending) return
            mutation.mutate(leave.id, {
              onSuccess: () => {
                onDeleted()
                onClose()
              },
            })
          }}
        >
          {mutation.isPending ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden />
              {t('common.processing')}
            </>
          ) : (
            t('actions.delete')
          )}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  )
}
