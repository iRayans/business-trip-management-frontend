import { useTranslation } from 'react-i18next'
import { formatDate } from '@/lib/format'

/** A date-only API value in an LTR island, or the approved "not specified" text. */
export function TripDate({ value }: { value: string | null }) {
  const { t } = useTranslation()
  if (value === null) {
    return (
      <span className="text-muted-foreground">{t('common.notSpecified')}</span>
    )
  }
  return <bdi dir="ltr">{formatDate(value)}</bdi>
}
