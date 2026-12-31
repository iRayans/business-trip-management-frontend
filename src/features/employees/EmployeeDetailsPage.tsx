import { ArrowRight, FileDown } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { Notice } from '@/components/shared/Notice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmployeeAllowanceSection } from '@/features/employees/EmployeeAllowanceSection'
import { getEmployeeErrorKey } from '@/features/employees/employee-errors'
import { useEmployee } from '@/features/employees/employee-queries'
import { EmployeeLeaveSummarySection } from '@/features/employees/EmployeeLeaveSummarySection'
import { EmployeeTripHistorySection } from '@/features/employees/EmployeeTripHistorySection'
import { EmployeeTypeBadge } from '@/features/employees/EmployeeTypeBadge'
import { EmployeeTripsReportDialog } from '@/features/reports/EmployeeTripsReportDialog'

// Employee ids are UUIDs; anything else cannot exist, so no request is made.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function BackLink() {
  const { t } = useTranslation()
  return (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link to="/employees">
        <ArrowRight aria-hidden />
        {t('actions.back')}
      </Link>
    </Button>
  )
}

/** Keyed by employee id so local state (selected year) never leaks between employees. */
export function EmployeeDetailsPage() {
  const { employeeId = '' } = useParams()
  if (!UUID_PATTERN.test(employeeId)) return <EmployeeNotFound />
  return <EmployeeDetails key={employeeId} employeeId={employeeId} />
}

function EmployeeNotFound() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <Notice variant="error">{t('employees.notFound')}</Notice>
    </div>
  )
}

function EmployeeDetails({ employeeId }: { employeeId: string }) {
  const { t } = useTranslation()
  const employee = useEmployee(employeeId)
  const [reporting, setReporting] = useState(false)

  if (employee.isPending) {
    return (
      <div
        className="flex flex-col gap-4"
        role="status"
        aria-label={t('common.loading')}
      >
        <BackLink />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (employee.isError) {
    return (
      <div className="flex flex-col gap-4">
        <BackLink />
        <div role="alert" className="flex flex-col items-start gap-3">
          <Notice variant="error" className="w-full">
            {t(getEmployeeErrorKey(employee.error))}
          </Notice>
          <Button variant="outline" onClick={() => void employee.refetch()}>
            {t('actions.retry')}
          </Button>
        </div>
      </div>
    )
  }

  const data = employee.data
  const fullName = `${data.firstName} ${data.lastName}`
  const statusBadge = (
    <Badge variant={data.isActive ? 'success' : 'scheduled'}>
      {t(
        data.isActive ? 'employees.status.active' : 'employees.status.inactive',
      )}
    </Badge>
  )

  return (
    <div className="flex flex-col gap-4">
      <BackLink />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-base font-semibold">
            <bdi>{fullName}</bdi>
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
            <span>{t('employees.employeeNumber')}</span>
            <bdi dir="ltr">{data.employeeNumber}</bdi>
            {statusBadge}
          </div>
        </div>
        <Button variant="outline" onClick={() => setReporting(true)}>
          <FileDown aria-hidden />
          {t('reports.employeeTripsReport.openAction')}
        </Button>
      </div>

      <EmployeeTripsReportDialog
        open={reporting}
        onOpenChange={setReporting}
        initialEmployee={data}
      />

      <Card aria-labelledby="employee-info-title">
        <CardHeader>
          <CardTitle id="employee-info-title">
            {t('employees.details')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label={t('employees.employeeNumber')}>
              <bdi dir="ltr">{data.employeeNumber}</bdi>
            </Field>
            <Field label={t('common.status')}>{statusBadge}</Field>
            <Field label={t('employees.firstName')}>
              <bdi>{data.firstName}</bdi>
            </Field>
            <Field label={t('employees.lastName')}>
              <bdi>{data.lastName}</bdi>
            </Field>
            <Field label={t('employees.phoneNumber')}>
              <bdi dir="ltr">{data.phoneNumber}</bdi>
            </Field>
            <Field label={t('employees.employeeType')}>
              <EmployeeTypeBadge type={data.employeeType} />
            </Field>
          </dl>
        </CardContent>
      </Card>

      {/* Independent queries: any one can fail without hiding the others. */}
      <EmployeeAllowanceSection employeeId={data.id} />
      <EmployeeLeaveSummarySection employeeId={data.id} />
      <EmployeeTripHistorySection employeeId={data.id} />
    </div>
  )
}
