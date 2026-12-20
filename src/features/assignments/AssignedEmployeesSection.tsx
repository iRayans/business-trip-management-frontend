import { Trash2, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable'
import { Notice } from '@/components/shared/Notice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AssignEmployeesDialog } from '@/features/assignments/AssignEmployeesDialog'
import { getAssignmentErrorKey } from '@/features/assignments/assignment-errors'
import { useAssignedEmployees } from '@/features/assignments/assignment-queries'
import { RemoveAssignmentDialog } from '@/features/assignments/RemoveAssignmentDialog'
import type { Employee } from '@/features/employees/employee-types'
import { formatNumber } from '@/lib/format'

type SuccessKey = 'assignments.assignSuccess' | 'assignments.removeSuccess'

interface AssignedEmployeesSectionProps {
  tripId: string
  /** Planned start date (`YYYY-MM-DD`); its year selects the allowance year in the assign dialog. */
  plannedStartDate: string | null
  /** Assignment changes are only possible while the trip is SCHEDULED. */
  canModify: boolean
}

export function AssignedEmployeesSection({
  tripId,
  plannedStartDate,
  canModify,
}: AssignedEmployeesSectionProps) {
  const { t } = useTranslation()
  const assigned = useAssignedEmployees(tripId)

  const [assigning, setAssigning] = useState(false)
  const [removing, setRemoving] = useState<Employee | null>(null)
  const [successKey, setSuccessKey] = useState<SuccessKey | null>(null)

  const employees = assigned.data?.employees
  const assignedIds = useMemo(
    () => new Set((employees ?? []).map((employee) => employee.id)),
    [employees],
  )

  const columns = useMemo<DataTableColumn<Employee>[]>(() => {
    const base: DataTableColumn<Employee>[] = [
      {
        id: 'employeeNumber',
        header: t('employees.employeeNumber'),
        cell: (employee) => <bdi dir="ltr">{employee.employeeNumber}</bdi>,
      },
      {
        id: 'fullName',
        header: t('employees.fullName'),
        cell: (employee) => (
          <bdi>{`${employee.firstName} ${employee.lastName}`}</bdi>
        ),
        className: 'whitespace-nowrap',
      },
      {
        id: 'phoneNumber',
        header: t('employees.phoneNumber'),
        cell: (employee) => <bdi dir="ltr">{employee.phoneNumber}</bdi>,
      },
      {
        id: 'status',
        header: t('common.status'),
        cell: (employee) => (
          <Badge variant={employee.isActive ? 'success' : 'scheduled'}>
            {t(
              employee.isActive
                ? 'employees.status.active'
                : 'employees.status.inactive',
            )}
          </Badge>
        ),
      },
    ]
    if (!canModify) return base
    return [
      ...base,
      {
        id: 'actions',
        header: t('common.actions'),
        className: 'w-px whitespace-nowrap',
        cell: (employee) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSuccessKey(null)
              setRemoving(employee)
            }}
          >
            <Trash2 aria-hidden />
            {t('assignments.remove')}
          </Button>
        ),
      },
    ]
  }, [t, canModify])

  return (
    <Card aria-labelledby="trip-assignments-title">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CardTitle id="trip-assignments-title">
              {t('assignments.assignedEmployees')}
            </CardTitle>
            {employees && (
              <Badge variant="outline" data-testid="assigned-count">
                {formatNumber(employees.length)}
              </Badge>
            )}
          </div>
          {canModify && (
            <Button
              size="sm"
              // The exclusion list must be known and current: not loading, not failed (stale data).
              disabled={!employees || assigned.isError}
              onClick={() => {
                setSuccessKey(null)
                setAssigning(true)
              }}
            >
              <UserPlus aria-hidden />
              {t('assignments.assign')}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {/* A dialog was open when the trip stopped being scheduled (e.g. after a 409). */}
        {!canModify && (assigning || removing !== null) && (
          <Notice variant="error">{t('assignments.onlyScheduled')}</Notice>
        )}
        {successKey && (
          <Notice
            variant="success"
            onDismiss={() => setSuccessKey(null)}
            dismissLabel={t('actions.close')}
          >
            {t(successKey)}
          </Notice>
        )}
        <DataTable
          columns={columns}
          rows={employees}
          getRowKey={(employee) => employee.id}
          caption={t('assignments.assignedEmployees')}
          isLoading={assigned.isPending}
          isRefreshing={assigned.isFetching && !assigned.isPending}
          errorMessage={
            assigned.isError
              ? t(getAssignmentErrorKey(assigned.error, 'read'))
              : undefined
          }
          retryLabel={t('actions.retry')}
          onRetry={() => void assigned.refetch()}
          emptyMessage={t('assignments.empty')}
          skeletonRows={3}
        />
      </CardContent>

      {/* Rendered unconditionally; both are forced closed once the trip is no longer scheduled. */}
      <AssignEmployeesDialog
        tripId={tripId}
        plannedStartDate={plannedStartDate}
        open={assigning && canModify}
        onOpenChange={setAssigning}
        assignedIds={assignedIds}
        onAssigned={() => setSuccessKey('assignments.assignSuccess')}
      />
      <RemoveAssignmentDialog
        tripId={tripId}
        employee={canModify ? removing : null}
        onClose={() => setRemoving(null)}
        onRemoved={() => setSuccessKey('assignments.removeSuccess')}
      />
    </Card>
  )
}
