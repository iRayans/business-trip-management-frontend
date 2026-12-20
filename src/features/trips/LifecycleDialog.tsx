import { LoaderCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getTodayInRiyadh } from '@/lib/dates'
import { useSingleSubmit } from '@/lib/use-single-submit'
import { getTripErrorKey } from '@/features/trips/trip-errors'
import {
  createActualDateSchema,
  type ActualDateKind,
  type ActualDateValues,
} from '@/features/trips/trip-form-schema'
import { useCompleteTrip, useStartTrip } from '@/features/trips/trip-queries'
import type { Trip } from '@/features/trips/trip-types'

interface LifecycleDialogProps {
  kind: ActualDateKind
  /** The trip to start or complete; the dialog is closed when null. */
  trip: Trip | null
  onClose: () => void
  onDone: () => void
}

export function LifecycleDialog({
  kind,
  trip,
  onClose,
  onDone,
}: LifecycleDialogProps) {
  return (
    <Dialog
      open={trip !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {trip && (
        // Mounted only while open, so the date defaults to today every time.
        <LifecycleContent
          kind={kind}
          trip={trip}
          onClose={onClose}
          onDone={onDone}
        />
      )}
    </Dialog>
  )
}

function LifecycleContent({
  kind,
  trip,
  onClose,
  onDone,
}: {
  kind: ActualDateKind
  trip: Trip
  onClose: () => void
  onDone: () => void
}) {
  const { t } = useTranslation()
  const start = useStartTrip(trip.id)
  const complete = useCompleteTrip(trip.id)
  const mutation = kind === 'start' ? start : complete
  const [errorKey, setErrorKey] = useState<ReturnType<
    typeof getTripErrorKey
  > | null>(null)

  // Completion may not precede the actual start date.
  const notBefore = kind === 'complete' ? trip.actualStartDate : null
  const schema = useMemo(
    () => createActualDateSchema(t, kind, notBefore),
    [t, kind, notBefore],
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ActualDateValues>({
    resolver: zodResolver(schema),
    // Today's Saudi business date; historical dates remain allowed.
    defaultValues: { actualDate: getTodayInRiyadh() },
  })

  const submit = useSingleSubmit(
    handleSubmit(async ({ actualDate }) => {
      setErrorKey(null)
      try {
        await mutation.mutateAsync(actualDate)
      } catch (error) {
        setErrorKey(getTripErrorKey(error, 'lifecycle'))
        return
      }
      onDone()
      onClose()
    }),
  )

  const starting = kind === 'start'
  const fieldError = errors.actualDate?.message

  return (
    <DialogContent
      className="sm:max-w-md"
      onInteractOutside={(event) => isSubmitting && event.preventDefault()}
      onEscapeKeyDown={(event) => isSubmitting && event.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>
          {t(starting ? 'trips.start' : 'trips.complete')}
        </DialogTitle>
        <DialogDescription>
          {t(
            starting ? 'trips.startConfirmation' : 'trips.completeConfirmation',
          )}
        </DialogDescription>
      </DialogHeader>

      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <p className="font-medium">
          <bdi>{trip.name}</bdi>
        </p>
        {errorKey && <Notice variant="error">{t(errorKey)}</Notice>}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="trip-actualDate">
            {t(starting ? 'trips.actualStartDate' : 'trips.actualEndDate')}
          </Label>
          <Input
            id="trip-actualDate"
            type="date"
            dir="ltr"
            className="text-start"
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={
              fieldError ? 'trip-actualDate-error' : 'trip-actualDate-hint'
            }
            {...register('actualDate')}
          />
          {fieldError ? (
            <p id="trip-actualDate-error" className="text-xs text-destructive">
              {fieldError}
            </p>
          ) : (
            <p
              id="trip-actualDate-hint"
              className="text-xs text-muted-foreground"
            >
              {t('trips.actualDateHint')}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            {t('actions.cancel')}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden />
                {t('common.processing')}
              </>
            ) : (
              t('actions.confirm')
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
