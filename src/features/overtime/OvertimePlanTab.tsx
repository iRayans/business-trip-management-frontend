import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { OvertimeErrorNotice } from '@/features/overtime/OvertimeErrorNotice'
import { OvertimeQuotaOverview } from '@/features/overtime/OvertimeQuotaOverview'
import { OvertimeQuotaSetupForm } from '@/features/overtime/OvertimeQuotaSetupForm'
import {
  getCurrentPeriod,
  getYearOptions,
  parseYearParam,
} from '@/features/overtime/overtime-periods'
import { useOvertimeQuota } from '@/features/overtime/overtime-queries'

/** Annual plan of the selected year: read-only when it exists, a setup form otherwise. */
export function OvertimePlanTab() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [currentYear] = useState(() => getCurrentPeriod().year)
  // The plan year lives in the URL (default: the current year).
  const year = parseYearParam(searchParams.get('planYear')) ?? currentYear
  const quota = useOvertimeQuota(year)

  const changeYear = (value: string) => {
    const params = new URLSearchParams(searchParams)
    params.set('planYear', value)
    setSearchParams(params)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-xs flex-col gap-1.5">
        <Label htmlFor="overtime-plan-year">{t('common.year')}</Label>
        <Select value={String(year)} onValueChange={changeYear}>
          <SelectTrigger id="overtime-plan-year" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {getYearOptions(currentYear, year).map((option) => (
              <SelectItem key={option} value={String(option)}>
                {String(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {quota.isPending ? (
        <div
          className="flex flex-col gap-3"
          role="status"
          aria-label={t('common.loading')}
        >
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : quota.isError ? (
        <div className="flex flex-col items-start gap-3">
          <OvertimeErrorNotice error={quota.error} className="w-full" />
          <Button variant="outline" onClick={() => void quota.refetch()}>
            {t('actions.retry')}
          </Button>
        </div>
      ) : quota.data.configured ? (
        <OvertimeQuotaOverview quota={quota.data} />
      ) : (
        // Keyed by year so a different year always starts a fresh form.
        <OvertimeQuotaSetupForm
          key={quota.data.year}
          year={year}
          quota={quota.data}
        />
      )}
    </div>
  )
}
