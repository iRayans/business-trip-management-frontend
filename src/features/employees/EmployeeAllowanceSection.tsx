import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Days } from '@/features/assignments/AllowancePanel'
import { useAllowance } from '@/features/assignments/assignment-queries'
import type { Allowance } from '@/features/assignments/assignment-types'
import { getTodayInRiyadh } from '@/lib/dates'
import { cn } from '@/lib/utils'

/** How many Gregorian years (current year first) can be selected. */
const SELECTABLE_YEARS = 10

function SummaryCard({
  label,
  children,
  className,
  tinted = false,
  testId,
}: {
  label: string
  children: React.ReactNode
  className?: string
  tinted?: boolean
  testId: string
}) {
  return (
    <Card size="sm" className={className} data-testid={testId}>
      <CardContent className="flex flex-col gap-1">
        <dt
          className={cn(
            'text-xs',
            tinted ? 'opacity-80' : 'text-muted-foreground',
          )}
        >
          {label}
        </dt>
        <dd className="text-lg font-semibold">{children}</dd>
      </CardContent>
    </Card>
  )
}

/**
 * Every figure is shown exactly as returned by the backend. The only frontend
 * decision is how to present the sign of `remainingDays`.
 */
function AllowanceSummary({ allowance }: { allowance: Allowance }) {
  const { t } = useTranslation()
  const exceeded = allowance.remainingDays < 0
  const exhausted = allowance.remainingDays === 0

  const remainingClass = exceeded
    ? 'border-transparent bg-destructive-surface text-destructive'
    : exhausted
      ? 'border-transparent bg-warning text-warning-foreground'
      : 'border-transparent bg-success text-success-foreground'

  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label={t('allowance.annualLimit')}
          testId="allowance-limit"
        >
          <Days value={allowance.annualAllowance} />
        </SummaryCard>
        <SummaryCard
          label={t('allowance.consumedDays')}
          testId="allowance-consumed"
        >
          <Days value={allowance.consumedDays} />
        </SummaryCard>
        <SummaryCard
          label={t('allowance.remainingDays')}
          className={remainingClass}
          tinted
          testId="allowance-remaining"
        >
          <Days value={allowance.remainingDays} />
        </SummaryCard>
      </dl>
      {(exceeded || exhausted) && (
        <Notice
          variant="warning"
          className={exceeded ? 'bg-destructive-surface text-destructive' : ''}
        >
          <p className="font-medium" data-testid="allowance-notice">
            {t(exceeded ? 'allowance.exceeded' : 'allowance.exhausted')}
          </p>
        </Notice>
      )}
    </>
  )
}

/**
 * Annual allowance for one employee and a selectable Gregorian year. It has its
 * own query (keyed by employee and year), so changing the year never touches
 * the trip history, and a failure here never hides the rest of the page.
 * It is informational only: nothing on this page is blocked by it.
 */
export function EmployeeAllowanceSection({
  employeeId,
}: {
  employeeId: string
}) {
  const { t } = useTranslation()
  const [currentYear] = useState(() => Number(getTodayInRiyadh().slice(0, 4)))
  const [year, setYear] = useState(currentYear)
  const allowance = useAllowance(employeeId, year)

  const years = Array.from(
    { length: SELECTABLE_YEARS },
    (_, index) => currentYear - index,
  )

  return (
    <Card aria-labelledby="employee-allowance-title">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <CardTitle id="employee-allowance-title">
              {t('allowance.title')}
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="employee-allowance-year">
              {t('allowance.year')}
            </Label>
            <Select
              value={String(year)}
              onValueChange={(value) => setYear(Number(value))}
            >
              <SelectTrigger id="employee-allowance-year" className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {String(option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {allowance.isPending ? (
          <div
            role="status"
            aria-label={t('accessibility.loading')}
            className="grid gap-3 sm:grid-cols-3"
          >
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : allowance.isError ? (
          // Never shown as zero consumption or a full balance.
          <Notice variant="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{t('allowance.unavailable')}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void allowance.refetch()}
              >
                {t('actions.retry')}
              </Button>
            </div>
          </Notice>
        ) : (
          <AllowanceSummary allowance={allowance.data} />
        )}
      </CardContent>
    </Card>
  )
}
