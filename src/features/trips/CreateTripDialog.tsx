import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCreateTrip } from '@/features/trips/trip-queries'
import { EMPTY_TRIP_FORM } from '@/features/trips/trip-form-schema'
import { TripForm } from '@/features/trips/TripForm'

interface CreateTripDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}

export function CreateTripDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateTripDialogProps) {
  const { t } = useTranslation()
  const create = useCreateTrip()

  return (
    <Dialog
      open={open}
      // Closing is ignored while the request is in flight.
      onOpenChange={(next) =>
        create.isPending ? undefined : onOpenChange(next)
      }
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('trips.create')}</DialogTitle>
          <DialogDescription>{t('trips.plannedDatesHint')}</DialogDescription>
        </DialogHeader>
        <TripForm
          mode="create"
          defaultValues={EMPTY_TRIP_FORM}
          onSubmit={async (request) => {
            await create.mutateAsync(request)
            onCreated()
            onOpenChange(false)
          }}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
