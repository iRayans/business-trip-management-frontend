import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { EmployeeType } from '@/features/employees/employee-types'

// A square, bordered, semibold chip so it never reads as a status pill.
const TYPE_CLASS: Record<EmployeeType, string> = {
  MILITARY:
    'border-military-foreground/40 bg-military text-military-foreground',
  CIVILIAN:
    'border-civilian-foreground/40 bg-civilian text-civilian-foreground',
}

/** Compact table form: an abbreviation whose tooltip and accessible name are the full label. */
export function EmployeeTypeBadge({ type }: { type: EmployeeType }) {
  const { t } = useTranslation()
  const label = t(`employees.type.${type}`)

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant="outline"
          tabIndex={0}
          aria-label={label}
          className={`h-6 min-w-6 cursor-default rounded-md px-1.5 font-semibold ${TYPE_CLASS[type]}`}
        >
          {t(`employees.typeShort.${type}`)}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
