import { CircleAlert, CircleCheck, TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const variants = {
  success: {
    className: 'bg-success text-success-foreground',
    icon: CircleCheck,
    role: 'status',
  },
  warning: {
    className: 'bg-warning text-warning-foreground',
    icon: TriangleAlert,
    role: 'status',
  },
  error: {
    className: 'bg-destructive-surface text-destructive',
    icon: CircleAlert,
    role: 'alert',
  },
} as const

interface NoticeProps {
  variant: keyof typeof variants
  children: ReactNode
  /** Renders a dismiss button; `dismissLabel` is its accessible name. */
  onDismiss?: () => void
  dismissLabel?: string
  className?: string
}

/** Inline message with text and an icon, so meaning never relies on color alone. */
export function Notice({
  variant,
  children,
  onDismiss,
  dismissLabel,
  className,
}: NoticeProps) {
  const { className: variantClass, icon: Icon, role } = variants[variant]
  return (
    <div
      role={role}
      className={cn(
        'flex items-start gap-2 rounded-lg p-3',
        variantClass,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {onDismiss && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="-my-0.5 shrink-0 hover:bg-foreground/10"
          aria-label={dismissLabel}
          onClick={onDismiss}
        >
          <X aria-hidden />
        </Button>
      )}
    </div>
  )
}
