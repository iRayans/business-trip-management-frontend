import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

type IconActionButtonProps = {
  icon: LucideIcon
  /** Accessible name and tooltip text; must come from the translations. */
  label: string
  disabled?: boolean
} & ({ onClick: () => void; to?: never } | { to: string; onClick?: never })

/**
 * Icon-only row action: a button, or a link when `to` is given. The tooltip
 * and `aria-label` both carry the same name.
 */
export function IconActionButton({
  icon: Icon,
  label,
  disabled = false,
  onClick,
  to,
}: IconActionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {to !== undefined ? (
          <Button variant="ghost" size="icon-sm" asChild>
            <Link to={to} aria-label={label}>
              <Icon aria-hidden />
            </Link>
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
          >
            <Icon aria-hidden />
          </Button>
        )}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
