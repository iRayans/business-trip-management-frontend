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
import { getEmployeeErrorKey } from '@/features/employees/employee-errors'
import { useSetEmployeeActive } from '@/features/employees/employee-queries'
import type { Employee } from '@/features/employees/employee-types'

interface SetActiveDialogProps {
  /** The employee to activate/deactivate; the dialog is closed when null. */
  employee: Employee | null
  onClose: () => void
  onDone: (activated: boolean) => void
}

export function SetActiveDialog({
  employee,
  onClose,
  onDone,
}: SetActiveDialogProps) {
  return (
    <AlertDialog
      open={employee !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {employee && (
        <SetActiveContent
          employee={employee}
          onClose={onClose}
          onDone={onDone}
        />
      )}
    </AlertDialog>
  )
}

function SetActiveContent({
  employee,
  onClose,
  onDone,
}: {
  employee: Employee
  onClose: () => void
  onDone: (activated: boolean) => void
}) {
  const { t } = useTranslation()
  const mutation = useSetEmployeeActive()
  const activating = !employee.isActive
  const name = `${employee.firstName} ${employee.lastName}`

  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {t(activating ? 'employees.activate' : 'employees.deactivate')}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {t(
            activating
              ? 'employees.activateConfirmation'
              : 'employees.deactivateConfirmation',
            { name },
          )}
        </AlertDialogDescription>
      </AlertDialogHeader>

      {mutation.isError && (
        <Notice variant="error">
          {t(getEmployeeErrorKey(mutation.error))}
        </Notice>
      )}

      <AlertDialogFooter>
        <AlertDialogCancel disabled={mutation.isPending}>
          {t('actions.cancel')}
        </AlertDialogCancel>
        <AlertDialogAction
          variant={activating ? 'default' : 'destructive'}
          disabled={mutation.isPending}
          onClick={(event) => {
            // Keep the dialog open until the server confirms.
            event.preventDefault()
            mutation.mutate(
              { id: employee.id, isActive: activating },
              {
                onSuccess: () => {
                  onDone(activating)
                  onClose()
                },
              },
            )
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
