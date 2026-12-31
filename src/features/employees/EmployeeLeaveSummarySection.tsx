import { Info } from 'lucide-react'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getEmployeeErrorKey } from '@/features/employees/employee-errors'
import { useEmployeeLeaveSummary } from '@/features/employees/employee-queries'
import type { EmployeeLeaveSummary } from '@/features/employees/employee-types'
import { LEAVE_TYPES } from '@/features/leaves/leave-types'
import { getTodayInRiyadh } from '@/lib/dates'
import { formatNumber } from '@/lib/format'

/** How many Gregorian years (current year first) can be selected. */
const SELECTABLE_YEARS = 10

function SummaryCard({
  label,
  value,
  testId,
}: {
  label: string
  value: number
  testId: string
}) {
  return (
    <Card size="sm" data-testid={testId}>
      <CardContent className="flex flex-col gap-1">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="text-lg font-semibold">
          <bdi dir="ltr">{formatNumber(value)}</bdi>
        </dd>
      </CardContent>
    </Card>
  )
}

/**
 * Totals and the overlap flag are shown as the backend returned them. All four
 * leave types are always listed; a type missing from the breakdown is zero.
 */
function LeaveSummary({ summary }: { summary: EmployeeLeaveSummary }) {
  const { t } = useTranslation()
  const rows = LEAVE_TYPES.map((leaveType) => {
    const entry = summary.breakdown.find((item) => item.leaveType === leaveType)
    return {
      leaveType,
      leaveCount: entry?.leaveCount ?? 0,
      recordedDays: entry?.recordedDays ?? 0,
    }
  })

  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-2">
        <SummaryCard
          label={t('employees.leaveSummary.totalLeaves')}
          value={summary.totalLeaves}
          testId="leave-summary-total-leaves"
        />
        <SummaryCard
          label={t('employees.leaveSummary.totalLeaveDays')}
          value={summary.totalLeaveDays}
          testId="leave-summary-total-days"
        />
      </dl>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('leaves.leaveType')}</TableHead>
            <TableHead>{t('employees.leaveSummary.leaveCount')}</TableHead>
            <TableHead>{t('employees.leaveSummary.recordedDays')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.leaveType}>
              <TableCell>{t(`leaves.leaveTypes.${row.leaveType}`)}</TableCell>
              <TableCell>
                <bdi dir="ltr">{formatNumber(row.leaveCount)}</bdi>
              </TableCell>
              <TableCell>
                <bdi dir="ltr">{formatNumber(row.recordedDays)}</bdi>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {summary.hasOverlappingLeaves && (
        <p
          className="flex items-start gap-2 text-xs text-muted-foreground"
          data-testid="leave-summary-overlap-note"
        >
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {t('employees.leaveSummary.overlapNote')}
        </p>
      )}
    </>
  )
}

/**
 * Leave summary for one employee and a selectable Gregorian year. It has its
 * own query (keyed by employee and year) and its own year selector, so it never
 * affects, or is hidden by, the other sections of the page.
 */
export function EmployeeLeaveSummarySection({
  employeeId,
}: {
  employeeId: string
}) {
  const { t } = useTranslation()
  const [currentYear] = useState(() => Number(getTodayInRiyadh().slice(0, 4)))
  const [year, setYear] = useState(currentYear)
  const summary = useEmployeeLeaveSummary(employeeId, year)

  const years = Array.from(
    { length: SELECTABLE_YEARS },
    (_, index) => currentYear - index,
  )

  return (
    <Card aria-labelledby="employee-leave-summary-title">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <CardTitle id="employee-leave-summary-title">
              {t('employees.leaveSummary.title')}
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="employee-leave-summary-year">
              {t('common.year')}
            </Label>
            <Select
              value={String(year)}
              onValueChange={(value) => setYear(Number(value))}
            >
              <SelectTrigger id="employee-leave-summary-year" className="w-24">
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
        {summary.isPending ? (
          <div
            role="status"
            aria-label={t('accessibility.loading')}
            className="flex flex-col gap-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
            <Skeleton className="h-32 w-full" />
          </div>
        ) : summary.isError ? (
          // Never shown as zero leaves.
          <Notice variant="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{t(getEmployeeErrorKey(summary.error))}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void summary.refetch()}
              >
                {t('actions.retry')}
              </Button>
            </div>
          </Notice>
        ) : (
          <LeaveSummary summary={summary.data} />
        )}
      </CardContent>
    </Card>
  )
}
