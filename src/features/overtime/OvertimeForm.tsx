import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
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
import { Skeleton } from '@/components/ui/skeleton'
import { useSingleSubmit } from '@/lib/use-single-submit'
import { EmployeePicker } from '@/features/overtime/EmployeePicker'
import { OvertimeErrorNotice } from '@/features/overtime/OvertimeErrorNotice'
import { getConflictMonths } from '@/features/overtime/overtime-errors'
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
import { useOvertimeQuota } from '@/features/overtime/overtime-queries'
import {
  getMonthAvailability,
  getQuotaMonth,
  getSelectableMonths,
  isMonthSelectable,
  type OriginalPeriod,
} from '@/features/overtime/overtime-quota'
import type { OvertimeBatchRequest } from '@/features/overtime/overtime-types'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface OvertimeFormProps {
  /** Adding allows one to twelve months; editing changes exactly one record's month. */
  mode: 'create' | 'edit'
  defaultValues: Partial<OvertimeFormInput>
  /** The record being edited; its own month stays selectable even when full. */
  original?: OriginalPeriod
  /** Resolves on success and rejects with the API error otherwise. */
  onSubmit: (request: OvertimeBatchRequest) => Promise<unknown>
  onCancel: () => void
}

export function OvertimeForm({
  mode,
  defaultValues,
  original,
  onSubmit,
  onCancel,
}: OvertimeFormProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createOvertimeFormSchema(t), [t])
  const [currentYear] = useState(() => getCurrentPeriod().year)
  // The last failed save; its months (duplicates, full months) are highlighted.
  const [submitError, setSubmitError] = useState<unknown>(null)

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OvertimeFormInput, unknown, OvertimeFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  const year = useWatch({ control, name: 'year' })
  const chosenMonths = useWatch({ control, name: 'months' }) ?? []

  // Availability of the chosen year. The year is part of the query key, so a
  // quick switch between years can never show (or use) another year's answer.
  const quota = useOvertimeQuota(year)
  const quotaData = quota.data
  const quotaReady =
    quotaData !== undefined && quotaData.configured && !quota.isFetching

  // What is chosen and still allowed; a refetch may have filled a month meanwhile.
  const selectedMonths = quotaData
    ? chosenMonths.filter((month) =>
        isMonthSelectable(quotaData, month, original),
      )
    : []
  const selectableMonths = quotaData
    ? getSelectableMonths(quotaData, original)
    : []

  // Months the backend named (duplicates, full months); selected ones are highlighted.
  const conflictMonths = getConflictMonths(submitError)

  const submit = useSingleSubmit(
    handleSubmit(async (values) => {
      // Nothing selectable is chosen (e.g. availability changed meanwhile).
      if (selectedMonths.length === 0) return
      setSubmitError(null)
      try {
        // Only months that are still available are sent.
        await onSubmit(
          toOvertimeBatchRequest({ ...values, months: selectedMonths }),
        )
      } catch (error) {
        // The form (and every selected value) stays as it is on any error;
        // the backend conflict also refreshes availability.
        setSubmitError(error)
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

  const monthsLoading = year !== undefined && quota.isPending
  const monthsDisabled = isSubmitting || !quotaReady

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {submitError !== null && <OvertimeErrorNotice error={submitError} />}

      <div className="flex flex-col gap-1.5">
        <Label id="overtime-employee-label">{t('overtime.employee')}</Label>
        <Controller
          control={control}
          name="employee"
          render={({ field }) => (
            <EmployeePicker
              value={field.value}
              onChange={(employee) => {
                setSubmitError(null)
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
                setSubmitError(null)
                field.onChange(Number(value))
                // Availability differs per year, so earlier choices no longer apply.
                setValue('months', [])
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
                {getYearOptions(currentYear, field.value).map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {String(option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {fieldError('year')}
      </div>

      {quota.isError && (
        <div className="flex flex-col items-start gap-2">
          <OvertimeErrorNotice error={quota.error} className="w-full" />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void quota.refetch()}
          >
            {t('actions.retry')}
          </Button>
        </div>
      )}

      {quotaData && !quotaData.configured && (
        <Notice variant="warning">
          <p className="font-medium">{t('overtime.quota.notConfigured')}</p>
          <p>{t('overtime.quota.setupFirst')}</p>
          <Button variant="outline" size="sm" className="mt-2" asChild>
            <Link
              to={`/overtime?tab=plan&planYear=${quotaData.year}`}
              onClick={onCancel}
            >
              {t('overtime.tabs.plan')}
            </Link>
          </Button>
        </Notice>
      )}

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label id="overtime-months-label">
            {t(mode === 'create' ? 'overtime.monthsField' : 'overtime.month')}
          </Label>
          {mode === 'create' && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={
                  monthsDisabled ||
                  selectableMonths.length === 0 ||
                  selectedMonths.length === selectableMonths.length
                }
                // Only months that still have a free seat.
                onClick={() => setValue('months', selectableMonths)}
              >
                {t('actions.selectAll')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSubmitting || chosenMonths.length === 0}
                onClick={() => {
                  setSubmitError(null)
                  setValue('months', [])
                }}
              >
                {t('actions.deselectAll')}
              </Button>
            </div>
          )}
        </div>
        <Controller
          control={control}
          name="months"
          render={({ field }) => {
            const toggle = (month: OvertimeMonth) => {
              if (mode === 'edit') {
                field.onChange([month])
              } else {
                field.onChange(
                  selectedMonths.includes(month)
                    ? selectedMonths.filter((item) => item !== month)
                    : [...selectedMonths, month],
                )
              }
            }
            return (
              <div
                role="group"
                aria-labelledby="overtime-months-label"
                aria-busy={monthsLoading}
                aria-invalid={errors.months ? true : undefined}
                className="grid grid-cols-2 gap-2 sm:grid-cols-4"
              >
                {OVERTIME_MONTHS.map((month) => {
                  if (monthsLoading) {
                    return <Skeleton key={month} className="h-12 w-full" />
                  }
                  const entry = quotaData
                    ? getQuotaMonth(quotaData, month)
                    : undefined
                  const availability = entry && getMonthAvailability(entry)
                  const selectable =
                    quotaReady &&
                    quotaData !== undefined &&
                    isMonthSelectable(quotaData, month, original)
                  const selected = selectedMonths.includes(month)
                  const conflicting = selected && conflictMonths.includes(month)
                  const detail =
                    entry === undefined || availability === undefined
                      ? undefined
                      : availability === 'unallocated'
                        ? t('overtime.quota.unallocated')
                        : t(
                            availability === 'available'
                              ? 'overtime.quota.availabilityAvailable'
                              : 'overtime.quota.availabilityFull',
                            {
                              remaining: formatNumber(entry.remainingSeats),
                              allocated: formatNumber(entry.allocatedSeats),
                            },
                          )
                  return (
                    <button
                      key={month}
                      type="button"
                      ref={month === 1 ? field.ref : undefined}
                      disabled={isSubmitting || !selectable}
                      aria-pressed={selected}
                      onBlur={field.onBlur}
                      onClick={() => toggle(month)}
                      className={cn(
                        'flex min-h-12 flex-col items-center justify-center rounded-lg border px-2 py-1 text-sm transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed',
                        selected
                          ? 'border-primary bg-primary font-medium text-primary-foreground'
                          : selectable
                            ? 'border-border bg-transparent text-foreground hover:bg-accent'
                            : availability === 'full'
                              ? 'border-transparent bg-warning text-warning-foreground'
                              : 'border-dashed border-border bg-transparent text-muted-foreground',
                        conflicting &&
                          'border-destructive bg-destructive-surface text-destructive hover:bg-destructive-surface',
                      )}
                    >
                      <span>{t(`overtime.months.${month}`)}</span>
                      {detail !== undefined && (
                        <span className="text-xs font-normal">{detail}</span>
                      )}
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
          disabled={isSubmitting || !quotaReady || selectedMonths.length === 0}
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
