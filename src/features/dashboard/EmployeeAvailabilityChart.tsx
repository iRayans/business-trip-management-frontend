import {
  Cell,
  Pie,
  PieChart,
  Tooltip,
  type TooltipContentProps,
} from 'recharts'
import { useTranslation } from 'react-i18next'
import type { DashboardSummary } from '@/features/dashboard/dashboard-types'
import { formatNumber } from '@/lib/format'

type AvailabilityKey = 'available' | 'onLeave' | 'onTrip'

interface AvailabilitySlice {
  key: AvailabilityKey
  value: number
  percent: number
  /** Theme token (CSS variable) of the slice and its legend marker. */
  color: string
}

const COLORS: Record<AvailabilityKey, string> = {
  available: 'var(--success-foreground)',
  onLeave: 'var(--warning-foreground)',
  onTrip: 'var(--info-foreground)',
}

const CHART_SIZE = 160

/** Display-only share of the active employees; zero active employees gives 0%. */
function toPercent(value: number, activeEmployees: number): number {
  return activeEmployees > 0 ? Math.round((value / activeEmployees) * 100) : 0
}

function Figures({ value, percent }: { value: number; percent: number }) {
  return (
    <span className="flex items-center gap-1.5">
      <bdi dir="ltr" className="font-semibold">
        {formatNumber(value)}
      </bdi>
      <bdi dir="ltr" className="text-muted-foreground">
        {formatNumber(percent)}%
      </bdi>
    </span>
  )
}

function AvailabilityTooltip({ active, payload }: TooltipContentProps) {
  const { t } = useTranslation()
  // The payload is the slice object passed to <Pie data>.
  const slice = active
    ? (payload[0]?.payload as AvailabilitySlice | undefined)
    : undefined
  if (!slice) return null
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden
          className="size-2 rounded-full"
          style={{ backgroundColor: slice.color }}
        />
        {t(`dashboard.availability.${slice.key}`)}
      </span>
      <Figures value={slice.value} percent={slice.percent} />
    </div>
  )
}

/**
 * Today's employee availability as a donut with a legend. The backend decides
 * who is available, on leave or on a trip; the only calculation here is each
 * share of the active employees, for display.
 */
export function EmployeeAvailabilityChart({
  summary,
}: {
  summary: DashboardSummary
}) {
  const { t } = useTranslation()
  const { activeEmployees } = summary

  const slices: AvailabilitySlice[] = (
    [
      ['available', summary.availableEmployees],
      ['onLeave', summary.employeesOnLeave],
      ['onTrip', summary.employeesOnTrip],
    ] as const
  ).map(([key, value]) => ({
    key,
    value,
    percent: toPercent(value, activeEmployees),
    color: COLORS[key],
  }))
  // Nothing to draw yet: show a neutral ring instead of an empty chart.
  const hasData = slices.some((slice) => slice.value > 0)

  return (
    <section
      aria-labelledby="dashboard-availability-title"
      className="flex flex-col gap-3"
      data-testid="dashboard-availability"
    >
      <h3 id="dashboard-availability-title" className="text-sm font-medium">
        {t('dashboard.availability.title')}
      </h3>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
        <div
          className="relative shrink-0"
          style={{ width: CHART_SIZE, height: CHART_SIZE }}
        >
          <PieChart
            width={CHART_SIZE}
            height={CHART_SIZE}
            accessibilityLayer={false}
          >
            <Pie
              data={hasData ? slices : [{ key: 'empty', value: 1 }]}
              dataKey="value"
              nameKey="key"
              innerRadius={54}
              outerRadius={76}
              paddingAngle={hasData ? 2 : 0}
              cornerRadius={3}
              startAngle={90}
              endAngle={-270}
              stroke="var(--card)"
              strokeWidth={2}
              isAnimationActive
              animationDuration={600}
            >
              {hasData ? (
                slices.map((slice) => (
                  <Cell key={slice.key} fill={slice.color} />
                ))
              ) : (
                <Cell fill="var(--border)" />
              )}
            </Pie>
            {hasData && (
              <Tooltip content={AvailabilityTooltip} animationDuration={150} />
            )}
          </PieChart>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <bdi dir="ltr" className="text-2xl leading-none font-semibold">
              {formatNumber(summary.availableEmployees)}
            </bdi>
            <span className="mt-1 text-xs text-muted-foreground">
              {t('dashboard.availability.available')}
            </span>
          </div>
        </div>

        <ul className="flex w-full max-w-80 flex-col gap-2 sm:w-72">
          {slices.map((slice) => (
            <li
              key={slice.key}
              className="flex items-center gap-4 rounded-md border border-border px-3 py-2"
              data-testid={`dashboard-availability-${slice.key}`}
            >
              <span className="flex min-w-20 items-center gap-2">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                {t(`dashboard.availability.${slice.key}`)}
              </span>
              <Figures value={slice.value} percent={slice.percent} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
