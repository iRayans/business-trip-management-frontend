import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useSingleSubmit } from '@/lib/use-single-submit'
import { getTripErrorKey } from '@/features/trips/trip-errors'
import {
  createTripFormSchema,
  toTripRequest,
  type TripFormInput,
  type TripFormValues,
} from '@/features/trips/trip-form-schema'
import { TRIP_TYPES, type TripRequest } from '@/features/trips/trip-types'

interface TripFormProps {
  mode: 'create' | 'edit'
  defaultValues: Partial<TripFormInput>
  /** Resolves on success and rejects with the API error otherwise. */
  onSubmit: (request: TripRequest) => Promise<unknown>
  onCancel: () => void
}

// Dates are LTR values (YYYY-MM-DD) aligned with the RTL layout.
const dateInputClass = 'text-start'

export function TripForm({
  mode,
  defaultValues,
  onSubmit,
  onCancel,
}: TripFormProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createTripFormSchema(t), [t])
  const [formErrorKey, setFormErrorKey] = useState<ReturnType<
    typeof getTripErrorKey
  > | null>(null)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TripFormInput, unknown, TripFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  const submit = useSingleSubmit(
    handleSubmit(async (values) => {
      setFormErrorKey(null)
      try {
        await onSubmit(toTripRequest(values))
      } catch (error) {
        setFormErrorKey(
          getTripErrorKey(error, mode === 'create' ? 'create' : 'update'),
        )
      }
    }),
  )

  const selectedType = useWatch({ control, name: 'type' })

  const fieldError = (name: keyof TripFormInput) => {
    const message = errors[name]?.message
    return message ? (
      <p id={`trip-${name}-error`} className="text-xs text-destructive">
        {message}
      </p>
    ) : null
  }
  const invalidProps = (name: keyof TripFormInput) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `trip-${name}-error` : undefined,
  })
  const optionalMark = (
    <span className="ms-1 text-xs font-normal text-muted-foreground">
      {t('common.optional')}
    </span>
  )

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {formErrorKey && <Notice variant="error">{t(formErrorKey)}</Notice>}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="trip-name">{t('trips.name')}</Label>
        <Input
          id="trip-name"
          autoComplete="off"
          {...invalidProps('name')}
          {...register('name')}
        />
        {fieldError('name')}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="trip-decisionNumber">{t('trips.decisionNumber')}</Label>
        {/* Text (not number) input so leading zeros are kept; numeric keypad on mobile. */}
        <Input
          id="trip-decisionNumber"
          type="text"
          inputMode="numeric"
          dir="ltr"
          className="text-start"
          autoComplete="off"
          {...invalidProps('decisionNumber')}
          {...register('decisionNumber')}
        />
        {fieldError('decisionNumber')}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="trip-destination">{t('trips.destination')}</Label>
        <Input
          id="trip-destination"
          autoComplete="off"
          {...invalidProps('destination')}
          {...register('destination')}
        />
        {fieldError('destination')}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="trip-type">{t('trips.type')}</Label>
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <Select
              value={field.value ?? ''}
              onValueChange={field.onChange}
              name={field.name}
            >
              <SelectTrigger
                id="trip-type"
                ref={field.ref}
                onBlur={field.onBlur}
                className="w-full"
                {...invalidProps('type')}
              >
                <SelectValue placeholder={t('common.selectOption')} />
              </SelectTrigger>
              <SelectContent>
                {TRIP_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {t(`tripType.${type}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {selectedType && !errors.type && (
          <p className="text-xs text-muted-foreground">
            {t(
              selectedType === 'DOMESTIC'
                ? 'tripType.domesticHint'
                : 'tripType.internationalHint',
            )}
          </p>
        )}
        {fieldError('type')}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="trip-purpose">
          {t('trips.purpose')}
          {optionalMark}
        </Label>
        <Textarea
          id="trip-purpose"
          rows={3}
          {...invalidProps('purpose')}
          {...register('purpose')}
        />
        {fieldError('purpose')}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="trip-startDate">
            {t('trips.plannedStartDate')}
            {optionalMark}
          </Label>
          <Input
            id="trip-startDate"
            type="date"
            dir="ltr"
            className={dateInputClass}
            {...invalidProps('startDate')}
            {...register('startDate')}
          />
          {fieldError('startDate')}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="trip-endDate">
            {t('trips.plannedEndDate')}
            {optionalMark}
          </Label>
          <Input
            id="trip-endDate"
            type="date"
            dir="ltr"
            className={dateInputClass}
            {...invalidProps('endDate')}
            {...register('endDate')}
          />
          {fieldError('endDate')}
        </div>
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
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden />
              {t('common.saving')}
            </>
          ) : (
            t(mode === 'create' ? 'actions.save' : 'actions.saveChanges')
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}
