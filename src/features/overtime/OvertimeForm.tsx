import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useSingleSubmit } from '@/lib/use-single-submit'
import { EmployeePicker } from '@/features/overtime/EmployeePicker'
import {
  getDuplicateMonths,
  getOvertimeErrorKey,
} from '@/features/overtime/overtime-errors'
import {
  createOvertimeFormSchema,
  toOvertimeBatchRequest,
  type OvertimeFormInput,
  type OvertimeFormValues,
} from '@/features/overtime/overtime-form-schema'
import {
  getCurrentPeriod,
  getYearOptions,
  OVERTIME_MONTHS,
  type OvertimeMonth,
} from '@/features/overtime/overtime-periods'
import type { OvertimeBatchRequest } from '@/features/overtime/overtime-types'
import { cn } from '@/lib/utils'

interface OvertimeFormProps {
  /** Adding allows one to twelve months; editing changes exactly one record's month. */
  mode: 'create' | 'edit'
  defaultValues: Partial<OvertimeFormInput>
  /** Resolves on success and rejects with the API error otherwise. */
  onSubmit: (request: OvertimeBatchRequest) => Promise<unknown>
  onCancel: () => void
}

export function OvertimeForm({
  mode,
  defaultValues,
  onSubmit,
  onCancel,
}: OvertimeFormProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createOvertimeFormSchema(t), [t])
  const [currentYear] = useState(() => getCurrentPeriod().year)
  const [formErrorKey, setFormErrorKey] = useState<ReturnType<
    typeof getOvertimeErrorKey
  > | null>(null)
  // Months the backend reported as already registered for this employee and year.
  const [conflictMonths, setConflictMonths] = useState<OvertimeMonth[]>([])

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OvertimeFormInput, unknown, OvertimeFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  const selectedMonths = useWatch({ control, name: 'months' }) ?? []
  // Only conflicts that are still selected need attention.
  const activeConflicts = conflictMonths.filter((month) =>
    selectedMonths.includes(month),
  )

  const submit = useSingleSubmit(
    handleSubmit(async (values) => {
      setFormErrorKey(null)
      setConflictMonths([])
      try {
        await onSubmit(toOvertimeBatchRequest(values))
      } catch (error) {
        // The form (and every selected value) stays as it is on any error.
        setConflictMonths(getDuplicateMonths(error) ?? [])
        setFormErrorKey(getOvertimeErrorKey(error))
      }
    }),
  )

  const fieldError = (name: keyof OvertimeFormInput) => {
    const message = errors[name]?.message
    return message ? (
      <p id={`overtime-${name}-error`} className="text-xs text-destructive">
        {message}
      </p>
    ) : null
  }
  const invalidProps = (name: keyof OvertimeFormInput) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `overtime-${name}-error` : undefined,
  })

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {conflictMonths.length > 0
        ? activeConflicts.length > 0 && (
            <Notice variant="error">
              {t('overtime.duplicateMonths', {
                months: activeConflicts
                  .map((month) => t(`overtime.months.${month}`))
                  .join('، '),
              })}
            </Notice>
          )
        : formErrorKey && <Notice variant="error">{t(formErrorKey)}</Notice>}

      <div className="flex flex-col gap-1.5">
        <Label id="overtime-employee-label">{t('overtime.employee')}</Label>
        <Controller
          control={control}
          name="employee"
          render={({ field }) => (
            <EmployeePicker
              value={field.value}
              onChange={(employee) => {
                setConflictMonths([])
                field.onChange(employee)
              }}
              disabled={isSubmitting}
              labelledBy="overtime-employee-label"
              invalid={errors.employee !== undefined}
            />
          )}
        />
        {fieldError('employee')}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="overtime-year">{t('common.year')}</Label>
        <Controller
          control={control}
          name="year"
          render={({ field }) => (
            <Select
              value={field.value === undefined ? '' : String(field.value)}
              onValueChange={(value) => {
                setConflictMonths([])
                field.onChange(Number(value))
              }}
              name={field.name}
              disabled={isSubmitting}
            >
              <SelectTrigger
                id="overtime-year"
                ref={field.ref}
                onBlur={field.onBlur}
                className="w-full"
                {...invalidProps('year')}
              >
                <SelectValue placeholder={t('common.selectOption')} />
              </SelectTrigger>
              <SelectContent>
                {getYearOptions(currentYear, field.value).map((year) => (
                  <SelectItem key={year} value={String(year)}>
                    {String(year)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {fieldError('year')}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label id="overtime-months-label">
            {t(mode === 'create' ? 'overtime.monthsField' : 'overtime.month')}
          </Label>
          {mode === 'create' && (
            <Controller
              control={control}
              name="months"
              render={({ field }) => (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={
                      isSubmitting ||
                      (field.value?.length ?? 0) === OVERTIME_MONTHS.length
                    }
                    onClick={() => field.onChange([...OVERTIME_MONTHS])}
                  >
                    {t('actions.selectAll')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSubmitting || (field.value?.length ?? 0) === 0}
                    onClick={() => {
                      setConflictMonths([])
                      field.onChange([])
                    }}
                  >
                    {t('actions.deselectAll')}
                  </Button>
                </div>
              )}
            />
          )}
        </div>
        <Controller
          control={control}
          name="months"
          render={({ field }) => {
            const value = field.value ?? []
            const toggle = (month: OvertimeMonth) => {
              if (mode === 'edit') {
                field.onChange([month])
              } else {
                field.onChange(
                  value.includes(month)
                    ? value.filter((item) => item !== month)
                    : [...value, month],
                )
              }
            }
            return (
              <div
                role="group"
                aria-labelledby="overtime-months-label"
                aria-invalid={errors.months ? true : undefined}
                className="grid grid-cols-2 gap-2 sm:grid-cols-4"
              >
                {OVERTIME_MONTHS.map((month) => {
                  const selected = value.includes(month)
                  const conflicting = selected && conflictMonths.includes(month)
                  return (
                    <button
                      key={month}
                      type="button"
                      ref={month === 1 ? field.ref : undefined}
                      disabled={isSubmitting}
                      aria-pressed={selected}
                      onBlur={field.onBlur}
                      onClick={() => toggle(month)}
                      className={cn(
                        'h-9 rounded-lg border px-2 text-sm transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                        selected
                          ? 'border-primary bg-primary font-medium text-primary-foreground'
                          : 'border-border bg-transparent text-foreground hover:bg-accent',
                        conflicting &&
                          'border-destructive bg-destructive-surface text-destructive hover:bg-destructive-surface',
                      )}
                    >
                      {t(`overtime.months.${month}`)}
                    </button>
                  )
                })}
              </div>
            )
          }}
        />
        {fieldError('months')}
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          {t('actions.cancel')}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || selectedMonths.length === 0}
        >
          {isSubmitting ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden />
              {t('common.saving')}
            </>
          ) : (
            t('actions.save')
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}
