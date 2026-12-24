import { zodResolver } from '@hookform/resolvers/zod'
import { Equal, Info, ListPlus, LoaderCircle, RotateCcw } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { OvertimeErrorNotice } from '@/features/overtime/OvertimeErrorNotice'
import { OvertimeMonthStepper } from '@/features/overtime/OvertimeMonthStepper'
import { OvertimeQuotaBulkValueDialog } from '@/features/overtime/OvertimeQuotaBulkValueDialog'
import { OvertimeQuotaProgress } from '@/features/overtime/OvertimeQuotaProgress'
import { OvertimeQuotaStatCards } from '@/features/overtime/OvertimeQuotaStatCards'
import {
  OVERTIME_MONTHS,
  type OvertimeMonth,
} from '@/features/overtime/overtime-periods'
import {
  createOvertimeQuotaFormSchema,
  parseSeats,
  toOvertimeQuotaRequest,
  type OvertimeQuotaFormInput,
  type OvertimeQuotaFormValues,
} from '@/features/overtime/overtime-quota-form-schema'
import { useCreateOvertimeQuota } from '@/features/overtime/overtime-queries'
import type { OvertimeQuota } from '@/features/overtime/overtime-types'
import { formatNumber } from '@/lib/format'

interface OvertimeQuotaSetupFormProps {
  year: number
  /** The year's (unconfigured) response; its monthly usage is the lowest each month may get. */
  quota: OvertimeQuota
}

const EMPTY_VALUES: OvertimeQuotaFormInput = {
  totalSeats: '',
  allocations: OVERTIME_MONTHS.map(() => '0'),
}

/**
 * Entry of a new annual plan. The plan cannot be changed once saved, so the
 * request is only sent after the administrator confirms.
 */
export function OvertimeQuotaSetupForm({
  year,
  quota,
}: OvertimeQuotaSetupFormProps) {
  const { t } = useTranslation()
  const create = useCreateOvertimeQuota()
  const [pending, setPending] = useState<OvertimeQuotaFormValues | null>(null)
  const [submitError, setSubmitError] = useState<unknown>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const inFlight = useRef(false)

  // Seats already used per month (January first); allocations cannot go below them.
  const minimums = useMemo(
    () =>
      OVERTIME_MONTHS.map(
        (month) =>
          quota.months.find((entry) => entry.month === month)?.usedSeats ?? 0,
      ),
    [quota.months],
  )
  const schema = useMemo(
    () => createOvertimeQuotaFormSchema(t, minimums),
    [t, minimums],
  )

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<OvertimeQuotaFormInput, unknown, OvertimeQuotaFormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: EMPTY_VALUES,
  })

  // Live totals while typing; invalid text counts as zero until it is fixed.
  const totalText = useWatch({ control, name: 'totalSeats' })
  const allocationTexts = useWatch({ control, name: 'allocations' })
  const totalSeats = parseSeats(totalText)
  const allocatedSeats = (allocationTexts ?? []).reduce(
    (sum, text) => sum + parseSeats(text),
    0,
  )

  // Shown as the numbers are typed; saving stays blocked until the totals fit.
  const overAllocated = allocatedSeats > totalSeats
  const monthCount = OVERTIME_MONTHS.length
  const hasUnallocatedSeats = totalSeats - allocatedSeats > 0

  // Quick actions only change the local form; nothing is sent until the plan is saved.
  const setAllMonths = (seats: number) =>
    setValue(
      'allocations',
      OVERTIME_MONTHS.map(() => String(seats)),
      { shouldValidate: true, shouldDirty: true },
    )
  // Seats left over after an even split stay unallocated for manual distribution.
  const distributeEvenly = () =>
    setAllMonths(Math.floor(totalSeats / monthCount))
  const unallocatedAtConfirm =
    pending === null
      ? 0
      : pending.totalSeats -
        pending.allocations.reduce((sum, seats) => sum + seats, 0)

  const confirmSave = async () => {
    if (pending === null || inFlight.current) return
    inFlight.current = true
    setSubmitError(null)
    try {
      await create.mutateAsync(toOvertimeQuotaRequest(year, pending))
      // The plan is now cached as configured, so this form is replaced by the read-only view.
    } catch (error) {
      setSubmitError(error)
      setPending(null)
    } finally {
      inFlight.current = false
    }
  }

  const fieldError = (message: string | undefined, id: string) =>
    message ? (
      <p id={id} className="text-xs text-destructive">
        {message}
      </p>
    ) : null

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setSubmitError(null)
        void handleSubmit((values) => setPending(values))(event)
      }}
      className="flex flex-col gap-4"
    >
      <div
        role="status"
        className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground"
      >
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          {t('overtime.quota.notConfigured')} {t('overtime.quota.setupFirst')}
        </p>
      </div>

      {submitError !== null && <OvertimeErrorNotice error={submitError} />}

      <div className="flex max-w-xs flex-col gap-1.5">
        <Label htmlFor="overtime-quota-total">
          {t('overtime.quota.totalSeats')}
        </Label>
        <Input
          id="overtime-quota-total"
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          aria-invalid={errors.totalSeats ? true : undefined}
          aria-describedby={
            errors.totalSeats ? 'overtime-quota-total-error' : undefined
          }
          className="text-start"
          {...register('totalSeats')}
        />
        {fieldError(errors.totalSeats?.message, 'overtime-quota-total-error')}
      </div>

      <OvertimeQuotaStatCards
        totalSeats={totalSeats}
        allocatedSeats={allocatedSeats}
        unallocatedSeats={totalSeats - allocatedSeats}
        usedSeats={quota.usedSeats}
        showUsedSeats={false}
      />

      {overAllocated && (
        <p role="alert" className="text-sm text-destructive">
          {t('overtime.errors.annualQuotaExceeded')}
        </p>
      )}

      <Card size="sm">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={totalSeats < monthCount}
              onClick={distributeEvenly}
            >
              <Equal aria-hidden />
              {t('overtime.quota.distributeEvenly')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setBulkOpen(true)}
            >
              <ListPlus aria-hidden />
              {t('overtime.quota.setAllMonths')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAllMonths(0)}
            >
              <RotateCcw aria-hidden />
              {t('overtime.quota.resetAllocations')}
            </Button>
          </div>

          <OvertimeQuotaProgress
            totalSeats={totalSeats}
            allocatedSeats={allocatedSeats}
          />

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {OVERTIME_MONTHS.map((month: OvertimeMonth, index) => {
              const monthLabel = t(`overtime.months.${month}`)
              return (
                <Controller
                  key={month}
                  control={control}
                  name={`allocations.${index}`}
                  render={({ field }) => (
                    <OvertimeMonthStepper
                      id={`overtime-quota-month-${month}`}
                      name={field.name}
                      monthLabel={monthLabel}
                      decrementLabel={t('overtime.quota.decreaseMonth', {
                        month: monthLabel,
                      })}
                      incrementLabel={t('overtime.quota.increaseMonth', {
                        month: monthLabel,
                      })}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      inputRef={field.ref}
                      canIncrement={hasUnallocatedSeats}
                      error={errors.allocations?.[index]?.message}
                    />
                  )}
                />
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={create.isPending || overAllocated}>
          {t('overtime.quota.savePlan')}
        </Button>
      </div>

      <OvertimeQuotaBulkValueDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        totalSeats={totalSeats}
        onApply={(seats) => {
          setAllMonths(seats)
          setBulkOpen(false)
        }}
      />

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !create.isPending) setPending(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('actions.confirm')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('overtime.quota.confirmDescription')}
            </AlertDialogDescription>
            {unallocatedAtConfirm > 0 && (
              <p className="text-sm font-medium text-warning-foreground">
                {t('overtime.quota.confirmUnallocatedWarning', {
                  seats: formatNumber(unallocatedAtConfirm),
                })}
              </p>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={create.isPending}>
              {t('actions.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={create.isPending}
              onClick={(event) => {
                // Stay open until the server answers.
                event.preventDefault()
                void confirmSave()
              }}
            >
              {create.isPending ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden />
                  {t('common.saving')}
                </>
              ) : (
                t('actions.confirm')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
