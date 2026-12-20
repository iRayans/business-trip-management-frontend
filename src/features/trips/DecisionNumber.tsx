import { useTranslation } from 'react-i18next'

/** A decision number as an LTR island (leading zeros kept), or the approved "not specified" text. */
export function DecisionNumber({ value }: { value: string | null }) {
  const { t } = useTranslation()
  if (value === null || value === '') {
    return (
      <span className="text-muted-foreground">{t('common.notSpecified')}</span>
    )
  }
  return <bdi dir="ltr">{value}</bdi>
}
