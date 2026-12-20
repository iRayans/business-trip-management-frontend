import {
  Eye,
  FileDown,
  MoreHorizontal,
  Pencil,
  UserCheck,
  UserX,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconActionButton } from '@/components/shared/IconActionButton'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { Employee } from '@/features/employees/employee-types'

interface EmployeeRowActionsProps {
  employee: Employee
  onEdit: () => void
  onReport: () => void
  onToggleActive: () => void
}

/** View and edit stay visible; the other actions live in the "…" menu. */
export function EmployeeRowActions({
  employee,
  onEdit,
  onReport,
  onToggleActive,
}: EmployeeRowActionsProps) {
  const { t } = useTranslation()
  const menuLabel = t('accessibility.openActions')

  return (
    <div className="flex items-center gap-1">
      <IconActionButton
        icon={Eye}
        label={t('actions.viewDetails')}
        to={`/employees/${encodeURIComponent(employee.id)}`}
      />
      <IconActionButton
        icon={Pencil}
        label={t('actions.edit')}
        onClick={onEdit}
      />
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={menuLabel}
              >
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>{menuLabel}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onReport}>
            <FileDown aria-hidden />
            {t('reports.employeeTripsReport.openAction')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onToggleActive}>
            {employee.isActive ? (
              <UserX aria-hidden />
            ) : (
              <UserCheck aria-hidden />
            )}
            {t(
              employee.isActive ? 'employees.deactivate' : 'employees.activate',
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
