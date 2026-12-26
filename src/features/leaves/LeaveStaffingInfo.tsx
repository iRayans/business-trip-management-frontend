import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessageKey } from '@/lib/api-error'
import { formatDate } from '@/lib/format'
import { useDashboardSummary } from '@/features/dashboard/dashboard-queries'
import { useEmployee } from '@/features/employees/employee-queries'
import {
  getLeaveEmployeeName,
  groupByEmployee,
} from '@/features/leaves/leave-dates'
import {
  useOtherEmployeesOnLeave,
  type LeaveRange,
} from '@/features/leaves/leave-queries'
import type { EmployeeLeave } from '@/features/leaves/leave-types'

/** The count (with a total when available) and the expandable per-employee details. */
function StaffingSummary({
  employeeId,
  employeeCount,
  leaves,
}: {
  employeeId: string
  employeeCount: number
  leaves: EmployeeLeave[]
}) {
  const { t } = useTranslation()
  const detailsId = useId()
  const [expanded, setExpanded] = useState(false)

  // The total comes from the existing APIs: active employees (dashboard summary)
  // minus the selected employee when they are active. If either is unavailable,
  // only the overlapping count is shown.
  const selectedEmployee = useEmployee(employeeId)
  const summary = useDashboardSummary()

  // Avoid showing the count first and the total a moment later.
  if (selectedEmployee.isPending || summary.isPending) {
    return (
      <div role="status" aria-label={t('common.loading')}>
        <Skeleton className="h-4 w-56" />
      </div>
    )
  }
  const total =
    selectedEmployee.isSuccess && summary.isSuccess
      ? Math.max(
          0,
          summary.data.activeEmployees -
            (selectedEmployee.data.isActive ? 1 : 0),
        )
      : null

  return (
    <div className="flex flex-col gap-2">
      {/* The whole sentence is the toggle, in the theme's informational (non-warning) color. */}
      <Button
        type="button"
        variant="link"
        className="h-auto cursor-pointer justify-start p-0 text-start font-normal whitespace-normal text-info-foreground hover:text-info-foreground/80"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={() => setExpanded((value) => !value)}
      >
        {t(
          total === null
            ? 'leaves.staffing.summaryCountOnly'
            : 'leaves.staffing.summaryWithTotal',
          { employeeCount, total },
        )}
      </Button>

      <div id={detailsId} hidden={!expanded}>
        <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto">
          {groupByEmployee(leaves).map((group) => (
            <li
              key={group.employee.employeeId}
              className="flex flex-col gap-0.5 rounded-lg border border-border px-3 py-2"
            >
              <span className="flex flex-wrap items-center gap-x-2">
                <bdi className="font-medium">
                  {getLeaveEmployeeName(group.employee)}
                </bdi>
                <bdi dir="ltr" className="text-muted-foreground">
                  {group.employee.employeeNumber}
                </bdi>
              </span>
              <ul className="flex flex-col gap-0.5 text-muted-foreground">
                {group.leaves.map((leave) => (
                  <li key={leave.id} className="flex flex-wrap gap-x-3">
                    <span>{t(`leaves.leaveTypes.${leave.leaveType}`)}</span>
                    <span>
                      {t('leaves.startDate')}:{' '}
                      <bdi dir="ltr">{formatDate(leave.startDate)}</bdi>
                    </span>
                    <span>
                      {t('leaves.endDate')}:{' '}
                      <bdi dir="ltr">{formatDate(leave.endDate)}</bdi>
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function StaffingBody({ range }: { range: LeaveRange }) {
  const { t } = useTranslation()
  const others = useOtherEmployeesOnLeave(range)

  if (others.isPending) {
    return (
      <div role="status" aria-label={t('common.loading')}>
        <Skeleton className="h-4 w-56" />
      </div>
    )
  }

  if (others.isError) {
    return (
      <p className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
        {t(getErrorMessageKey(others.error))}
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={() => void others.refetch()}
        >
          {t('actions.retry')}
        </Button>
      </p>
    )
  }

  const { employeeCount, leaves } = others.data
  if (employeeCount === 0) {
    return <p className="text-muted-foreground">{t('leaves.staffing.none')}</p>
  }

  return (
    <StaffingSummary
      employeeId={range.employeeId}
      employeeCount={employeeCount}
      leaves={leaves}
    />
  )
}

/**
 * Informational staffing context for the selected period: how many other
 * employees are on leave, with the details one click away. It never blocks or
 * interrupts saving. Always visible; shows "—" until the employee and a valid
 * date range are set.
 */
export function LeaveStaffingInfo({ range }: { range: LeaveRange | null }) {
  const { t } = useTranslation()
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-1.5 border-t border-border pt-3 text-sm"
    >
      <h3 id={titleId} className="text-xs font-medium text-muted-foreground">
        {t('leaves.staffing.title')}
      </h3>
      {range === null ? (
        // Nothing to look up until the employee and a valid date range are set.
        <p className="text-muted-foreground">{t('common.emptyValue')}</p>
      ) : (
        // Keyed by the range so a change starts a fresh, collapsed section.
        <StaffingBody
          key={`${range.employeeId}|${range.startDate}|${range.endDate}`}
          range={range}
        />
      )}
    </section>
  )
}
