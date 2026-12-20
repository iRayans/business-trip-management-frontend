import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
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
import { getEmployeeErrorKey } from '@/features/employees/employee-errors'
import {
  createEmployeeFormSchema,
  type EmployeeFormDefaults,
  type EmployeeFormValues,
} from '@/features/employees/employee-form-schema'
import { EMPLOYEE_TYPES } from '@/features/employees/employee-types'
import { ApiError, getFieldErrorNames } from '@/lib/api-error'

interface EmployeeFormProps {
  mode: 'create' | 'edit'
  defaultValues: EmployeeFormDefaults
  /** Resolves on success and rejects with the API error otherwise. */
  onSubmit: (values: EmployeeFormValues) => Promise<unknown>
  onCancel: () => void
}

// Identifiers are LTR but must align with the RTL layout.
const ltrInputClass = 'text-start'

export function EmployeeForm({
  mode,
  defaultValues,
  onSubmit,
  onCancel,
}: EmployeeFormProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createEmployeeFormSchema(t), [t])
  const [formErrorKey, setFormErrorKey] = useState<ReturnType<
    typeof getEmployeeErrorKey
  > | null>(null)

  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  // react-hook-form does not block re-entrant submits, and the button only
  // becomes disabled after a re-render, so guard against repeated submission here.
  const inFlight = useRef(false)

  const submitValues = handleSubmit(async (values) => {
    setFormErrorKey(null)
    try {
      await onSubmit(values)
    } catch (error) {
      if (
        mode === 'create' &&
        error instanceof ApiError &&
        error.kind === 'conflict'
      ) {
        // 409 on creation: duplicate employee number.
        setError('employeeNumber', {
          message: t('employees.duplicateNumber'),
        })
        setFocus('employeeNumber')
        return
      }
      const serverFields = getFieldErrorNames(error)
      if (serverFields.includes('phoneNumber')) {
        // The only server-side rule on this field besides "required" is the 05xxxxxxxx pattern.
        setError('phoneNumber', { message: t('validation.invalidPhone') })
        setFocus('phoneNumber')
        return
      }
      setFormErrorKey(getEmployeeErrorKey(error))
    }
  })

  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (inFlight.current) {
      event.preventDefault()
      return
    }
    inFlight.current = true
    void submitValues(event).finally(() => {
      inFlight.current = false
    })
  }

  const fieldError = (name: keyof EmployeeFormValues) => {
    const message = errors[name]?.message
    return message ? (
      <p id={`employee-${name}-error`} className="text-xs text-destructive">
        {message}
      </p>
    ) : null
  }
  const invalidProps = (name: keyof EmployeeFormValues) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `employee-${name}-error` : undefined,
  })

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {formErrorKey && <Notice variant="error">{t(formErrorKey)}</Notice>}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="employee-employeeNumber">
          {t('employees.employeeNumber')}
        </Label>
        {mode === 'create' ? (
          <Input
            id="employee-employeeNumber"
            dir="ltr"
            className={ltrInputClass}
            autoComplete="off"
            {...invalidProps('employeeNumber')}
            {...register('employeeNumber')}
          />
        ) : (
          // Immutable after creation: displayed but never submitted.
          <Input
            id="employee-employeeNumber"
            dir="ltr"
            className={`${ltrInputClass} bg-muted`}
            readOnly
            aria-readonly
            value={defaultValues.employeeNumber}
          />
        )}
        {fieldError('employeeNumber')}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="employee-firstName">{t('employees.firstName')}</Label>
          <Input
            id="employee-firstName"
            autoComplete="off"
            {...invalidProps('firstName')}
            {...register('firstName')}
          />
          {fieldError('firstName')}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="employee-lastName">{t('employees.lastName')}</Label>
          <Input
            id="employee-lastName"
            autoComplete="off"
            {...invalidProps('lastName')}
            {...register('lastName')}
          />
          {fieldError('lastName')}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="employee-phoneNumber">
          {t('employees.phoneNumber')}
        </Label>
        <Input
          id="employee-phoneNumber"
          type="tel"
          inputMode="numeric"
          dir="ltr"
          className={ltrInputClass}
          autoComplete="off"
          {...invalidProps('phoneNumber')}
          {...register('phoneNumber')}
        />
        {errors.phoneNumber ? (
          fieldError('phoneNumber')
        ) : (
          <p className="text-xs text-muted-foreground">
            {t('employees.phoneHint')}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="employee-employeeType">
          {t('employees.employeeType')}
        </Label>
        <Controller
          control={control}
          name="employeeType"
          render={({ field }) => (
            <Select
              value={field.value ?? ''}
              onValueChange={field.onChange}
              name={field.name}
            >
              <SelectTrigger
                id="employee-employeeType"
                ref={field.ref}
                onBlur={field.onBlur}
                className="w-full"
                {...invalidProps('employeeType')}
              >
                <SelectValue
                  placeholder={t('employees.employeeTypePlaceholder')}
                />
              </SelectTrigger>
              <SelectContent>
                {EMPLOYEE_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {t(`employees.typeShort.${type}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {fieldError('employeeType')}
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
