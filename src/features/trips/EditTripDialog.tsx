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
import { getTripErrorKey } from '@/features/trips/trip-errors'
import { useLatestTrip, useUpdateTrip } from '@/features/trips/trip-queries'
import { TripForm } from '@/features/trips/TripForm'

interface EditTripDialogProps {
  /** The trip being edited; the dialog is closed when null. */
  tripId: string | null
  onClose: () => void
  onUpdated: () => void
}

export function EditTripDialog({
  tripId,
  onClose,
  onUpdated,
}: EditTripDialogProps) {
  return (
    <Dialog
      open={tripId !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {tripId !== null && (
        // Mounted only while open, so every edit starts from a fresh fetch.
        <EditTripContent
          tripId={tripId}
          onClose={onClose}
          onUpdated={onUpdated}
        />
      )}
    </Dialog>
  )
}

function EditTripContent({
  tripId,
  onClose,
  onUpdated,
}: {
  tripId: string
  onClose: () => void
  onUpdated: () => void
}) {
  const { t } = useTranslation()
  const trip = useLatestTrip(tripId)
  const update = useUpdateTrip(tripId)

  return (
    <DialogContent
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      onInteractOutside={(event) => update.isPending && event.preventDefault()}
      onEscapeKeyDown={(event) => update.isPending && event.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>{t('trips.edit')}</DialogTitle>
        <DialogDescription>{t('trips.plannedDatesHint')}</DialogDescription>
      </DialogHeader>

      {trip.isPending ? (
        <div
          className="flex flex-col gap-4"
          role="status"
          aria-label={t('common.loading')}
        >
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : trip.isError ? (
        <div className="flex flex-col items-start gap-3">
          <Notice variant="error" className="w-full">
            {t(getTripErrorKey(trip.error, 'read'))}
          </Notice>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => void trip.refetch()}>
              {t('actions.retry')}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              {t('actions.close')}
            </Button>
          </div>
        </div>
      ) : trip.data.status !== 'SCHEDULED' ? (
        // Only scheduled trips can be edited; the latest status decides.
        <div className="flex flex-col items-start gap-3">
          <Notice variant="error" className="w-full">
            {t('trips.onlyScheduledEditable')}
          </Notice>
          <Button variant="ghost" onClick={onClose}>
            {t('actions.close')}
          </Button>
        </div>
      ) : (
        <TripForm
          mode="edit"
          defaultValues={{
            name: trip.data.name,
            decisionNumber: trip.data.decisionNumber ?? '',
            destination: trip.data.destination,
            type: trip.data.type,
            purpose: trip.data.purpose ?? '',
            startDate: trip.data.startDate ?? '',
            endDate: trip.data.endDate ?? '',
          }}
          onSubmit={async (request) => {
            await update.mutateAsync(request)
            onUpdated()
            onClose()
          }}
          onCancel={onClose}
        />
      )}
    </DialogContent>
  )
}
