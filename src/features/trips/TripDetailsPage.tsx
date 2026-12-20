import {
  ArrowRight,
  FileDown,
  LoaderCircle,
  Pencil,
  Play,
  Square,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AssignedEmployeesSection } from '@/features/assignments/AssignedEmployeesSection'
import { DecisionNumber } from '@/features/trips/DecisionNumber'
import { EditTripDialog } from '@/features/trips/EditTripDialog'
import { LifecycleDialog } from '@/features/trips/LifecycleDialog'
import { getTripErrorKey } from '@/features/trips/trip-errors'
import { useTrip } from '@/features/trips/trip-queries'
import { useTripPdfExport } from '@/features/trips/use-trip-pdf-export'
import { TripDate } from '@/features/trips/TripDate'
import { TripStatusBadge } from '@/features/trips/TripStatusBadge'

type SuccessKey =
  'trips.updateSuccess' | 'trips.startSuccess' | 'trips.completeSuccess'

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

/** Keyed by trip id so local state (dialogs, success notice) never leaks between trips. */
export function TripDetailsPage() {
  const { tripId = '' } = useParams()
  return <TripDetails key={tripId} tripId={tripId} />
}

function TripDetails({ tripId }: { tripId: string }) {
  const { t } = useTranslation()
  const trip = useTrip(tripId)

  const [editing, setEditing] = useState(false)
  const [starting, setStarting] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [successKey, setSuccessKey] = useState<SuccessKey | null>(null)
  const pdfExport = useTripPdfExport()

  const backLink = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link to="/trips">
        <ArrowRight aria-hidden />
        {t('actions.back')}
      </Link>
    </Button>
  )

  if (trip.isPending) {
    return (
      <div
        className="flex flex-col gap-4"
        role="status"
        aria-label={t('common.loading')}
      >
        {backLink}
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (trip.isError) {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <div role="alert" className="flex flex-col items-start gap-3">
          <Notice variant="error" className="w-full">
            {t(getTripErrorKey(trip.error, 'read'))}
          </Notice>
          <Button variant="outline" onClick={() => void trip.refetch()}>
            {t('actions.retry')}
          </Button>
        </div>
      </div>
    )
  }

  const data = trip.data

  return (
    <div className="flex flex-col gap-4">
      {backLink}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-base font-semibold">
            <bdi>{data.name}</bdi>
          </h2>
          <div className="flex items-center gap-2 text-muted-foreground">
            <span>{t('trips.details')}</span>
            <TripStatusBadge status={data.status} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data.status === 'SCHEDULED' && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setSuccessKey(null)
                  setEditing(true)
                }}
              >
                <Pencil aria-hidden />
                {t('trips.edit')}
              </Button>
              <Button
                onClick={() => {
                  setSuccessKey(null)
                  setStarting(true)
                }}
              >
                <Play aria-hidden />
                {t('trips.start')}
              </Button>
            </>
          )}
          {data.status === 'IN_PROGRESS' && (
            <Button
              onClick={() => {
                setSuccessKey(null)
                setCompleting(true)
              }}
            >
              <Square aria-hidden />
              {t('trips.complete')}
            </Button>
          )}
          {data.status === 'COMPLETED' && (
            <Button
              variant="outline"
              disabled={pdfExport.isExporting}
              onClick={() => void pdfExport.exportPdf(data)}
            >
              {pdfExport.isExporting ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden />
                  {t('common.processing')}
                </>
              ) : (
                <>
                  <FileDown aria-hidden />
                  {t('actions.exportPdf')}
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {pdfExport.error !== null && (
        <Notice
          variant="error"
          onDismiss={pdfExport.clearError}
          dismissLabel={t('actions.close')}
        >
          {t(getTripErrorKey(pdfExport.error, 'export'))}
        </Notice>
      )}

      {successKey && (
        <Notice
          variant="success"
          onDismiss={() => setSuccessKey(null)}
          dismissLabel={t('actions.close')}
        >
          {t(successKey)}
        </Notice>
      )}

      <Card>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label={t('trips.name')}>
              <bdi>{data.name}</bdi>
            </Field>
            <Field label={t('trips.decisionNumber')}>
              <DecisionNumber value={data.decisionNumber} />
            </Field>
            <Field label={t('trips.destination')}>
              <bdi>{data.destination}</bdi>
            </Field>
            <Field label={t('trips.type')}>{t(`tripType.${data.type}`)}</Field>
            <Field label={t('trips.status')}>
              <TripStatusBadge status={data.status} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t('trips.purpose')}>
                {data.purpose === null ? (
                  <span className="text-muted-foreground">
                    {t('common.notSpecified')}
                  </span>
                ) : (
                  <p className="break-words whitespace-pre-wrap">
                    <bdi>{data.purpose}</bdi>
                  </p>
                )}
              </Field>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Planned and actual dates are separate cards so they are never confused. */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card aria-labelledby="trip-planned-dates">
          <CardHeader>
            <CardTitle id="trip-planned-dates">
              {t('trips.plannedDates')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label={t('trips.plannedStartDate')}>
                <TripDate value={data.startDate} />
              </Field>
              <Field label={t('trips.plannedEndDate')}>
                <TripDate value={data.endDate} />
              </Field>
            </dl>
          </CardContent>
        </Card>
        <Card aria-labelledby="trip-actual-dates">
          <CardHeader>
            <CardTitle id="trip-actual-dates">
              {t('trips.actualDates')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label={t('trips.actualStartDate')}>
                <TripDate value={data.actualStartDate} />
              </Field>
              <Field label={t('trips.actualEndDate')}>
                <TripDate value={data.actualEndDate} />
              </Field>
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* Assignments can only change while the trip is scheduled. */}
      <AssignedEmployeesSection
        tripId={data.id}
        plannedStartDate={data.startDate}
        canModify={data.status === 'SCHEDULED'}
      />

      <EditTripDialog
        tripId={editing ? data.id : null}
        onClose={() => setEditing(false)}
        onUpdated={() => setSuccessKey('trips.updateSuccess')}
      />
      <LifecycleDialog
        kind="start"
        trip={starting ? data : null}
        onClose={() => setStarting(false)}
        onDone={() => setSuccessKey('trips.startSuccess')}
      />
      <LifecycleDialog
        kind="complete"
        trip={completing ? data : null}
        onClose={() => setCompleting(false)}
        onDone={() => setSuccessKey('trips.completeSuccess')}
      />
    </div>
  )
}
