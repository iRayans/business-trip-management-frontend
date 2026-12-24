import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import {
  getConflictMonths,
  getOvertimeErrorKey,
} from '@/features/overtime/overtime-errors'
import type { OvertimeMonth } from '@/features/overtime/overtime-periods'

interface OvertimeErrorNoticeProps {
  error: unknown
  /** Months to name; defaults to every month the error reports. */
  months?: OvertimeMonth[]
  className?: string
}

/**
 * An overtime error as approved Arabic text. Months the backend names (a
 * duplicate, a full month, a month below its usage) are shown by Arabic name.
 */
export function OvertimeErrorNotice({
  error,
  months = getConflictMonths(error),
  className,
}: OvertimeErrorNoticeProps) {
  const { t } = useTranslation()
  const key = getOvertimeErrorKey(error)
  const names = months.map((month) => t(`overtime.months.${month}`)).join('، ')
  // The duplicate sentence already has a place for the months.
  const namesInSentence = key === 'overtime.errors.duplicate' && names !== ''

  return (
    <Notice variant="error" className={className}>
      {namesInSentence ? (
        t('overtime.duplicateMonths', { months: names })
      ) : (
        <>
          {t(key)}
          {names !== '' && (
            <p className="mt-1">
              {t('overtime.monthsField')}: {names}
            </p>
          )}
        </>
      )}
    </Notice>
  )
}
