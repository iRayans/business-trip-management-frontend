import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useDashboardSummary } from '@/features/dashboard/dashboard-queries'
import { EmployeeAvailabilityChart } from '@/features/dashboard/EmployeeAvailabilityChart'
import type { DashboardSummary } from '@/features/dashboard/dashboard-types'
import { getErrorMessageKey } from '@/lib/api-error'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

type Emphasis = 'neutral' | 'warning' | 'destructive'

const EMPHASIS_CLASSES: Record<Emphasis, string> = {
  neutral: '',
  warning: 'border-transparent bg-warning text-warning-foreground',
  destructive: 'border-transparent bg-destructive-surface text-destructive',
}

/** Neutral metric card; color is only used when the count is a warning, and the label stays text. */
function StatCard({
  label,
  value,
  emphasis = 'neutral',
  testId,
}: {
  label: string
  value: number
  emphasis?: Emphasis
  testId: string
}) {
  return (
    <Card
      size="sm"
      className={cn(EMPHASIS_CLASSES[emphasis])}
      data-testid={testId}
    >
      <CardContent className="flex flex-col gap-1">
        <dt
          className={cn(
            'text-xs',
            emphasis === 'neutral' ? 'text-muted-foreground' : 'opacity-80',
          )}
        >
          {label}
        </dt>
        <dd className="text-2xl font-semibold">
          <bdi dir="ltr">{formatNumber(value)}</bdi>
        </dd>
      </CardContent>
    </Card>
  )
}

function StatSection({
  title,
  titleId,
  description,
  columns,
  children,
}: {
  title: string
  titleId: string
  description?: string
  columns: string
  children: React.ReactNode
}) {
  return (
    <Card aria-labelledby={titleId}>
      <CardHeader>
        <CardTitle id={titleId}>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <dl className={cn('grid gap-3', columns)}>{children}</dl>
      </CardContent>
    </Card>
  )
}

function SummaryContent({ summary }: { summary: DashboardSummary }) {
  const { t } = useTranslation()
  return (
    <>
      <Card aria-labelledby="dashboard-overview-title">
        <CardHeader>
          <CardTitle id="dashboard-overview-title">
            {t('dashboard.overview')}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-stretch gap-4 md:flex-row md:items-center md:gap-8">
          <dl className="md:w-56 md:shrink-0">
            <StatCard
              label={t('dashboard.totalEmployees')}
              value={summary.totalEmployees}
              testId="dashboard-total-employees"
            />
          </dl>
          <EmployeeAvailabilityChart summary={summary} />
        </CardContent>
      </Card>

      {/* `year` is the year the backend reported, shown as returned. */}
      <StatSection
        title={t('dashboard.yearSummary', { year: String(summary.year) })}
        titleId="dashboard-trips-title"
        description={t('dashboard.tripStatisticsNote')}
        columns="sm:grid-cols-3"
      >
        <StatCard
          label={t('dashboard.scheduledTrips')}
          value={summary.scheduledTrips}
          testId="dashboard-scheduled-trips"
        />
        <StatCard
          label={t('dashboard.ongoingTrips')}
          value={summary.ongoingTrips}
          testId="dashboard-ongoing-trips"
        />
        <StatCard
          label={t('dashboard.completedTrips')}
          value={summary.completedTrips}
          testId="dashboard-completed-trips"
        />
      </StatSection>

      {/* Informational only: nothing is blocked by these counts. */}
      <StatSection
        title={t('dashboard.allowanceWarnings')}
        titleId="dashboard-allowance-title"
        columns="sm:grid-cols-2"
      >
        <StatCard
          label={t('dashboard.exhaustedAllowance')}
          value={summary.exhaustedAllowance}
          emphasis={summary.exhaustedAllowance > 0 ? 'warning' : 'neutral'}
          testId="dashboard-exhausted-allowance"
        />
        <StatCard
          label={t('dashboard.exceededAllowance')}
          value={summary.exceededAllowance}
          emphasis={summary.exceededAllowance > 0 ? 'destructive' : 'neutral'}
          testId="dashboard-exceeded-allowance"
        />
      </StatSection>
    </>
  )
}

export function DashboardPage() {
  const { t } = useTranslation()
  const summary = useDashboardSummary()

  if (summary.isPending) {
    return (
      <div
        className="flex flex-col gap-4"
        role="status"
        aria-label={t('common.loading')}
      >
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }

  if (summary.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <Notice variant="error" className="w-full">
          {t(getErrorMessageKey(summary.error))}
        </Notice>
        <Button variant="outline" onClick={() => void summary.refetch()}>
          {t('actions.retry')}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <SummaryContent summary={summary.data} />
    </div>
  )
}
