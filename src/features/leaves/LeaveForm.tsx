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
import {
  getErrorMessageKey,
  getFieldErrorNames,
  type ErrorMessageKey,
} from '@/lib/api-error'
import { isValidDateOnly } from '@/lib/dates'
import { useSingleSubmit } from '@/lib/use-single-submit'
import { LeaveEmployeePicker } from '@/features/leaves/LeaveEmployeePicker'
import {
  LeaveOverlapWarningDialog,
  type LeaveWarning,
} from '@/features/leaves/LeaveOverlapWarningDialog'
import {
  listLeaveOverlaps,
  listLeaveOvertimeConflicts,
} from '@/features/leaves/leaves-api'
import { LeaveStaffingInfo } from '@/features/leaves/LeaveStaffingInfo'
import type { LeaveRange } from '@/features/leaves/leave-queries'
import {
  createLeaveFormSchema,
  toLeaveRequest,
  type LeaveFormInput,
  type LeaveFormValues,
} from '@/features/leaves/leave-form-schema'
import {
  LEAVE_LOCATION_TYPES,
  LEAVE_TYPES,
  type EmployeeLeaveRequest,
} from '@/features/leaves/leave-types'

interface LeaveFormProps {
  mode: 'create' | 'edit'
  /** The leave being edited; it is left out of the overlap check. */
  leaveId?: string
  defaultValues: Partial<LeaveFormInput>
  /** Resolves on success and rejects with the API error otherwise. */
  onSubmit: (request: EmployeeLeaveRequest) => Promise<unknown>
  onCancel: () => void
}

// Backend field names that map onto a form field (employee is `employeeId` there).
const BACKEND_FIELDS: Record<string, keyof LeaveFormInput> = {
  employeeId: 'employee',
  leaveType: 'leaveType',
  locationType: 'locationType',
  startDate: 'startDate',
  endDate: 'endDate',
}

export function LeaveForm({
  mode,
  leaveId,
  defaultValues,
  onSubmit,
  onCancel,
}: LeaveFormProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createLeaveFormSchema(t), [t])
  const [formErrorKey, setFormErrorKey] = useState<ErrorMessageKey | null>(null)
  // Set while the warning is open; the form values stay untouched.
  const [warning, setWarning] = useState<
    (LeaveWarning & { request: EmployeeLeaveRequest }) | null
  >(null)
  const [isSavingAnyway, setIsSavingAnyway] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LeaveFormInput, unknown, LeaveFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  // Staffing information is shown once the employee and a valid range are set.
  const [employee, startDate, endDate] = useWatch({
    control,
    name: ['employee', 'startDate', 'endDate'],
  })
  const staffingRange: LeaveRange | null =
    employee &&
    isValidDateOnly(startDate) &&
    isValidDateOnly(endDate) &&
    endDate >= startDate
      ? { employeeId: employee.employeeId, startDate, endDate }
      : null

  /** Returns whether the save succeeded; otherwise the error is shown on the form. */
  const save = async (request: EmployeeLeaveRequest) => {
    try {
      await onSubmit(request)
      return true
    } catch (error) {
      // Fields named by a backend validation error are marked; the notice
      // always shows the approved text, never the backend's own message.
      for (const name of getFieldErrorNames(error)) {
        const field = BACKEND_FIELDS[name]
        if (field) setError(field, { message: t('errors.badRequest') })
      }
      setFormErrorKey(getErrorMessageKey(error))
      return false
    }
  }

  const submit = useSingleSubmit(
    handleSubmit(async (values) => {
      setFormErrorKey(null)
      const request = toLeaveRequest(values)

      // Overlapping leaves and overtime months only warn. Both checks run in
      // parallel; if either fails that is an error (never "no conflicts"), and
      // saving again repeats them.
      const range = {
        employeeId: request.employeeId,
        startDate: request.startDate,
        endDate: request.endDate,
      }
      let found: LeaveWarning
      try {
        const [overlaps, overtimeMonths] = await Promise.all([
          listLeaveOverlaps({ ...range, excludeLeaveId: leaveId }),
          listLeaveOvertimeConflicts(range),
        ])
        found = { overlaps, overtimeMonths }
      } catch (error) {
        setFormErrorKey(getErrorMessageKey(error))
        return
      }
      if (found.overlaps.length > 0 || found.overtimeMonths.length > 0) {
        setWarning({ request, ...found })
        return
      }
      await save(request)
    }),
  )

  const continueDespiteWarning = async () => {
    if (warning === null || isSavingAnyway) return
    setIsSavingAnyway(true)
    const saved = await save(warning.request)
    setIsSavingAnyway(false)
    // On failure the warning closes and the error shows on the form.
    if (!saved) setWarning(null)
  }

  const fieldError = (name: keyof LeaveFormInput) => {
    const message = errors[name]?.message
    return message ? (
      <p id={`leave-${name}-error`} className="text-xs text-destructive">
        {message}
      </p>
    ) : null
  }
  const invalidProps = (name: keyof LeaveFormInput) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `leave-${name}-error` : undefined,
  })

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {formErrorKey && <Notice variant="error">{t(formErrorKey)}</Notice>}

      <div className="flex flex-col gap-1.5">
        <Label id="leave-employee-label">{t('leaves.employee')}</Label>
        <Controller
          control={control}
          name="employee"
          render={({ field }) => (
            <LeaveEmployeePicker
              value={field.value}
              onChange={field.onChange}
              disabled={isSubmitting}
              labelledBy="leave-employee-label"
              invalid={errors.employee !== undefined}
            />
          )}
        />
        {fieldError('employee')}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="leave-leaveType">{t('leaves.leaveType')}</Label>
          <Controller
            control={control}
            name="leaveType"
            render={({ field }) => (
              <Select
                value={field.value ?? ''}
                onValueChange={field.onChange}
                name={field.name}
                disabled={isSubmitting}
              >
                <SelectTrigger
                  id="leave-leaveType"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  className="w-full"
                  {...invalidProps('leaveType')}
                >
                  <SelectValue placeholder={t('common.selectOption')} />
                </SelectTrigger>
                <SelectContent>
                  {LEAVE_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(`leaves.leaveTypes.${type}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {fieldError('leaveType')}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="leave-locationType">{t('leaves.locationType')}</Label>
          <Controller
            control={control}
            name="locationType"
            render={({ field }) => (
              <Select
                value={field.value ?? ''}
                onValueChange={field.onChange}
                name={field.name}
                disabled={isSubmitting}
              >
                <SelectTrigger
                  id="leave-locationType"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  className="w-full"
                  {...invalidProps('locationType')}
                >
                  <SelectValue placeholder={t('common.selectOption')} />
                </SelectTrigger>
                <SelectContent>
                  {LEAVE_LOCATION_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(`leaves.locationTypes.${type}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {fieldError('locationType')}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="leave-startDate">{t('leaves.startDate')}</Label>
          <Input
            id="leave-startDate"
            type="date"
            dir="ltr"
            className="text-start"
            {...invalidProps('startDate')}
            {...register('startDate')}
          />
          {fieldError('startDate')}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="leave-endDate">{t('leaves.endDate')}</Label>
          <Input
            id="leave-endDate"
            type="date"
            dir="ltr"
            className="text-start"
            {...invalidProps('endDate')}
            {...register('endDate')}
          />
          {fieldError('endDate')}
        </div>
      </div>

      <LeaveStaffingInfo range={staffingRange} />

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
      <LeaveOverlapWarningDialog
        warning={warning}
        isSaving={isSavingAnyway}
        onCancel={() => setWarning(null)}
        onContinue={() => void continueDespiteWarning()}
      />
    </form>
  )
}
