import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { OVERTIME_MONTHS } from '@/features/overtime/overtime-periods'
import { SEAT_PATTERN } from '@/features/overtime/overtime-quota-form-schema'

interface OvertimeQuotaBulkValueDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  totalSeats: number
  /** Called with the seats to give every month; only changes the form, nothing is sent. */
  onApply: (seatsPerMonth: number) => void
}

function BulkValueBody({
  totalSeats,
  onApply,
  onCancel,
}: Omit<OvertimeQuotaBulkValueDialogProps, 'open' | 'onOpenChange'> & {
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)

  const trimmed = value.trim()
  let error: string | undefined
  if (trimmed === '') error = t('validation.required')
  else if (!SEAT_PATTERN.test(trimmed))
    error = t('overtime.errors.invalidInput')
  else if (Number(trimmed) * OVERTIME_MONTHS.length > totalSeats) {
    error = t('overtime.errors.annualQuotaExceeded')
  }

  const apply = () => {
    setTouched(true)
    if (error === undefined) onApply(Number(trimmed))
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('overtime.quota.setAllMonths')}</DialogTitle>
        <DialogDescription>
          {t('overtime.quota.setAllDescription')}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="overtime-quota-bulk-value">
          {t('overtime.quota.seatsPerMonth')}
        </Label>
        <Input
          id="overtime-quota-bulk-value"
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          autoFocus
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setTouched(true)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              apply()
            }
          }}
          aria-invalid={touched && error ? true : undefined}
          aria-describedby={
            touched && error ? 'overtime-quota-bulk-error' : undefined
          }
          className="text-start"
        />
        {touched && error && (
          <p
            id="overtime-quota-bulk-error"
            className="text-xs text-destructive"
          >
            {error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('actions.cancel')}
        </Button>
        <Button
          type="button"
          disabled={touched && error !== undefined}
          onClick={apply}
        >
          {t('actions.confirm')}
        </Button>
      </DialogFooter>
    </>
  )
}

/** Asks for one seat count to give all twelve months (the total may not exceed the annual quota). */
export function OvertimeQuotaBulkValueDialog({
  open,
  onOpenChange,
  totalSeats,
  onApply,
}: OvertimeQuotaBulkValueDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* The body unmounts when closed, so it always opens empty. */}
      <DialogContent>
        <BulkValueBody
          totalSeats={totalSeats}
          onApply={onApply}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
