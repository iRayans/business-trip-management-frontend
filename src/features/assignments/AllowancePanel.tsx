import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAllowance } from '@/features/assignments/assignment-queries'
import type { Allowance } from '@/features/assignments/assignment-types'
import type { Employee } from '@/features/employees/employee-types'
import { formatNumber } from '@/lib/format'

function Metric({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

/** A figure with its unit, isolated as LTR so a minus sign stays attached. */
export function Days({ value }: { value: number }) {
  const { t } = useTranslation()
  return (
    <span className="whitespace-nowrap">
      <bdi dir="ltr">{formatNumber(value)}</bdi> {t('allowance.daysUnit')}
    </span>
  )
}

/**
 * Every figure is shown exactly as returned by the backend. The only
 * frontend decision is whether to warn, based on the sign of `remainingDays`.
 */
function AllowanceDetails({
  allowance,
  name,
}: {
  allowance: Allowance
  name: string
}) {
  const { t } = useTranslation()
  const exceeded = allowance.remainingDays < 0
  const exhausted = allowance.remainingDays === 0

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label={t('allowance.year')}>
          <bdi dir="ltr">{String(allowance.year)}</bdi>
        </Metric>
        <Metric label={t('allowance.annualLimit')}>
          <Days value={allowance.annualAllowance} />
        </Metric>
        <Metric label={t('allowance.consumedDays')}>
          <Days value={allowance.consumedDays} />
        </Metric>
        <Metric label={t('allowance.remainingDays')}>
          <Days value={allowance.remainingDays} />
        </Metric>
      </dl>
      {(exceeded || exhausted) && (
        <Notice
          variant="warning"
          className={exceeded ? 'bg-destructive-surface text-destructive' : ''}
        >
          <p className="font-medium">
            {t(exceeded ? 'allowance.exceeded' : 'allowance.exhausted')}
          </p>
          <p>
            {t('allowance.assignmentWarning', {
              name,
            })}
          </p>
        </Notice>
      )}
    </>
  )
}

/** Only what the panel needs, so callers need not hold a full Employee. */
type PanelEmployee = Pick<Employee, 'id' | 'firstName' | 'lastName'>

function AllowanceItem({
  employee,
  year,
}: {
  employee: PanelEmployee
  year: number | undefined
}) {
  const { t } = useTranslation()
  const query = useAllowance(employee.id, year)
  const name = `${employee.firstName} ${employee.lastName}`

  return (
    <li
      data-testid="allowance-item"
      className="flex flex-col gap-3 rounded-lg border border-border p-3"
    >
      <p className="font-medium">
        <bdi>{name}</bdi>
      </p>
      {query.isPending ? (
        <div
          role="status"
          aria-label={t('accessibility.loading')}
          className="flex flex-col gap-2"
        >
          <Skeleton className="h-4 w-full max-w-sm" />
          <Skeleton className="h-4 w-full max-w-xs" />
        </div>
      ) : query.isError ? (
        // Never shown as zero consumption or a full balance.
        <Notice variant="warning">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{t('allowance.warningUnavailable')}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void query.refetch()}
            >
              {t('actions.retry')}
            </Button>
          </div>
        </Notice>
      ) : (
        <AllowanceDetails allowance={query.data} name={name} />
      )}
    </li>
  )
}

/**
 * Allowance for the selected employees only (never the whole employee list).
 * It is informational: nothing here disables or blocks the assignment.
 * Without `year` the backend's current year is used.
 */
export function AllowancePanel({
  employees,
  year,
}: {
  employees: PanelEmployee[]
  year?: number
}) {
  const { t } = useTranslation()
  if (employees.length === 0) return null

  return (
    <section
      aria-labelledby="allowance-panel-title"
      className="flex flex-col gap-3"
    >
      <div>
        <h3 id="allowance-panel-title" className="font-semibold">
          {t('allowance.title')}
        </h3>
        <p className="text-xs text-muted-foreground">
          {t('allowance.description')}
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {employees.map((employee) => (
          <AllowanceItem key={employee.id} employee={employee} year={year} />
        ))}
      </ul>
    </section>
  )
}
