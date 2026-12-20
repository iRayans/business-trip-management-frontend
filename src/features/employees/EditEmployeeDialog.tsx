import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { getEmployeeErrorKey } from '@/features/employees/employee-errors'
import {
  useEmployee,
  useUpdateEmployee,
} from '@/features/employees/employee-queries'
import { EmployeeForm } from '@/features/employees/EmployeeForm'

interface EditEmployeeDialogProps {
  /** The employee being edited; the dialog is closed when null. */
  employeeId: string | null
  onClose: () => void
  onUpdated: () => void
}

export function EditEmployeeDialog({
  employeeId,
  onClose,
  onUpdated,
}: EditEmployeeDialogProps) {
  return (
    <Dialog
      open={employeeId !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {employeeId !== null && (
        // Mounted only while open, so every edit starts from a fresh fetch.
        <EditEmployeeContent
          employeeId={employeeId}
          onClose={onClose}
          onUpdated={onUpdated}
        />
      )}
    </Dialog>
  )
}

function EditEmployeeContent({
  employeeId,
  onClose,
  onUpdated,
}: {
  employeeId: string
  onClose: () => void
  onUpdated: () => void
}) {
  const { t } = useTranslation()
  const employee = useEmployee(employeeId)
  const update = useUpdateEmployee(employeeId)

  return (
    <DialogContent
      className="sm:max-w-md"
      onInteractOutside={(event) => update.isPending && event.preventDefault()}
      onEscapeKeyDown={(event) => update.isPending && event.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>{t('employees.edit')}</DialogTitle>
        <DialogDescription>{t('employees.numberImmutable')}</DialogDescription>
      </DialogHeader>

      {employee.isPending ? (
        <div
          className="flex flex-col gap-4"
          role="status"
          aria-label={t('common.loading')}
        >
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : employee.isError ? (
        <div className="flex flex-col items-start gap-3">
          <Notice variant="error" className="w-full">
            {t(getEmployeeErrorKey(employee.error))}
          </Notice>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => void employee.refetch()}>
              {t('actions.retry')}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              {t('actions.close')}
            </Button>
          </div>
        </div>
      ) : (
        <EmployeeForm
          mode="edit"
          defaultValues={{
            employeeNumber: employee.data.employeeNumber,
            firstName: employee.data.firstName,
            lastName: employee.data.lastName,
            phoneNumber: employee.data.phoneNumber,
            employeeType: employee.data.employeeType,
          }}
          onSubmit={async (values) => {
            // The full PUT body: active status is preserved from the latest server state.
            await update.mutateAsync({
              firstName: values.firstName,
              lastName: values.lastName,
              phoneNumber: values.phoneNumber,
              employeeType: values.employeeType,
              isActive: employee.data.isActive,
            })
            onUpdated()
            onClose()
          }}
          onCancel={onClose}
        />
      )}
    </DialogContent>
  )
}
