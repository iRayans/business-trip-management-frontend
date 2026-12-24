import { Minus, Plus } from 'lucide-react'
import type { Ref } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { parseSeats } from '@/features/overtime/overtime-quota-form-schema'

interface OvertimeMonthStepperProps {
  id: string
  name: string
  monthLabel: string
  decrementLabel: string
  incrementLabel: string
  /** The typed text; only whole numbers count, anything else is treated as zero. */
  value: string
  onValueChange: (value: string) => void
  onBlur: () => void
  inputRef: Ref<HTMLInputElement>
  /** False once no unallocated seats remain. */
  canIncrement: boolean
  error?: string
}

/** Compact seat stepper for one month: name, then `-`, an editable number and `+`. */
export function OvertimeMonthStepper({
  id,
  name,
  monthLabel,
  decrementLabel,
  incrementLabel,
  value,
  onValueChange,
  onBlur,
  inputRef,
  canIncrement,
  error,
}: OvertimeMonthStepperProps) {
  const seats = parseSeats(value)
  const errorId = `${id}-error`

  return (
    <div className="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-card p-2 transition-colors hover:border-ring/60">
      <Label htmlFor={id} className="justify-center text-center">
        {monthLabel}
      </Label>
      {/* Numbers read left to right, so `-` stays on the left and `+` on the right. */}
      <div dir="ltr" className="flex w-full items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={decrementLabel}
          disabled={seats <= 0}
          onClick={() => onValueChange(String(Math.max(0, seats - 1)))}
        >
          <Minus aria-hidden />
        </Button>
        <Input
          id={id}
          name={name}
          ref={inputRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-7 px-1 text-center"
        />
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={incrementLabel}
          disabled={!canIncrement}
          onClick={() => onValueChange(String(seats + 1))}
        >
          <Plus aria-hidden />
        </Button>
      </div>
      {error && (
        <p id={errorId} className="text-center text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
