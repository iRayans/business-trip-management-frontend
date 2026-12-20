import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { TripStatus } from '@/features/trips/trip-types'

const VARIANTS = {
  SCHEDULED: 'scheduled',
  IN_PROGRESS: 'info',
  COMPLETED: 'success',
  CANCELLED: 'destructive',
} as const satisfies Record<TripStatus, string>

/** Status is always shown as text; color is only a secondary cue. */
export function TripStatusBadge({ status }: { status: TripStatus }) {
  const { t } = useTranslation()
  return <Badge variant={VARIANTS[status]}>{t(`tripStatus.${status}`)}</Badge>
}
