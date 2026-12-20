import { LoaderCircle } from 'lucide-react'
import { useRef } from 'react'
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
import { getAssignmentErrorKey } from '@/features/assignments/assignment-errors'
import { useRemoveAssignment } from '@/features/assignments/assignment-queries'
import type { Employee } from '@/features/employees/employee-types'

interface RemoveAssignmentDialogProps {
  tripId: string
  /** The employee to remove from the trip; the dialog is closed when null. */
  employee: Employee | null
  onClose: () => void
  onRemoved: () => void
}

export function RemoveAssignmentDialog({
  tripId,
  employee,
  onClose,
  onRemoved,
}: RemoveAssignmentDialogProps) {
  return (
    <AlertDialog
      open={employee !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {employee && (
        // Mounted only while open, so a previous error never carries over.
        <RemoveAssignmentContent
          tripId={tripId}
          employee={employee}
          onClose={onClose}
          onRemoved={onRemoved}
        />
      )}
    </AlertDialog>
  )
}

function RemoveAssignmentContent({
  tripId,
  employee,
  onClose,
  onRemoved,
}: {
  tripId: string
  employee: Employee
  onClose: () => void
  onRemoved: () => void
}) {
  const { t } = useTranslation()
  const mutation = useRemoveAssignment(tripId)
  // `isPending` only updates after a re-render, so a quick double click needs a synchronous guard.
  const inFlight = useRef(false)
  const name = `${employee.firstName} ${employee.lastName}`

  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{t('assignments.remove')}</AlertDialogTitle>
        <AlertDialogDescription>
          {t('assignments.removeConfirmation', { name })}
        </AlertDialogDescription>
      </AlertDialogHeader>

      {mutation.isError && (
        <Notice variant="error">
          {t(getAssignmentErrorKey(mutation.error, 'remove'))}
        </Notice>
      )}

      <AlertDialogFooter>
        <AlertDialogCancel disabled={mutation.isPending}>
          {t('actions.cancel')}
        </AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          disabled={mutation.isPending}
          onClick={(event) => {
            // Keep the dialog open until the server confirms.
            event.preventDefault()
            if (inFlight.current) return
            inFlight.current = true
            mutation.mutate(employee.id, {
              onSuccess: () => {
                onRemoved()
                onClose()
              },
              onSettled: () => {
                inFlight.current = false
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
            t('actions.confirm')
          )}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  )
}
