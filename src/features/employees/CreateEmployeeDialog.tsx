import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCreateEmployee } from '@/features/employees/employee-queries'
import { EmployeeForm } from '@/features/employees/EmployeeForm'

// No employeeType: nothing is preselected on creation.
const EMPTY_VALUES = {
  employeeNumber: '',
  firstName: '',
  lastName: '',
  phoneNumber: '',
}

interface CreateEmployeeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}

export function CreateEmployeeDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateEmployeeDialogProps) {
  const { t } = useTranslation()
  const create = useCreateEmployee()

  return (
    <Dialog
      open={open}
      // Closing is ignored while the request is in flight.
      onOpenChange={(next) =>
        create.isPending ? undefined : onOpenChange(next)
      }
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('employees.add')}</DialogTitle>
          <DialogDescription>
            {t('employees.numberImmutable')}
          </DialogDescription>
        </DialogHeader>
        <EmployeeForm
          mode="create"
          defaultValues={EMPTY_VALUES}
          onSubmit={async (values) => {
            await create.mutateAsync(values)
            onCreated()
            onOpenChange(false)
          }}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
