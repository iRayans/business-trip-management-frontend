import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { getOvertimeErrorKey } from '@/features/overtime/overtime-errors'
import { getCurrentPeriod } from '@/features/overtime/overtime-periods'
import {
  useLatestOvertime,
  useSaveOvertime,
} from '@/features/overtime/overtime-queries'
import { OvertimeForm } from '@/features/overtime/OvertimeForm'
import type { OvertimeBatchRequest } from '@/features/overtime/overtime-types'

/** `id` is the record being edited, or null when adding a new one. */
export interface OvertimeDialogTarget {
  id: string | null
}

interface OvertimeDialogProps {
  /** The dialog is closed when null. */
  target: OvertimeDialogTarget | null
  onClose: () => void
  onSaved: (created: boolean) => void
}

/** One dialog for both adding and editing an overtime record. */
export function OvertimeDialog({
  target,
  onClose,
  onSaved,
}: OvertimeDialogProps) {
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {target !== null && (
        // Mounted only while open, so every use starts fresh (and edits from a fresh fetch).
        <OvertimeDialogContent
          recordId={target.id}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  )
}

function OvertimeDialogContent({
  recordId,
  onClose,
  onSaved,
}: {
  recordId: string | null
  onClose: () => void
  onSaved: (created: boolean) => void
}) {
  const { t } = useTranslation()
  const save = useSaveOvertime(recordId)

  const submit = async (request: OvertimeBatchRequest) => {
    await save.mutateAsync(request)
    onSaved(recordId === null)
    onClose()
  }

  return (
    <DialogContent
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      aria-describedby={undefined}
      onInteractOutside={(event) => save.isPending && event.preventDefault()}
      onEscapeKeyDown={(event) => save.isPending && event.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle>
          {t(recordId === null ? 'overtime.add' : 'overtime.edit')}
        </DialogTitle>
      </DialogHeader>

      {recordId === null ? (
        <OvertimeForm
          mode="create"
          defaultValues={{
            year: getCurrentPeriod().year,
            months: [getCurrentPeriod().month],
          }}
          onSubmit={submit}
          onCancel={onClose}
        />
      ) : (
        <EditBody recordId={recordId} onSubmit={submit} onClose={onClose} />
      )}
    </DialogContent>
  )
}

function EditBody({
  recordId,
  onSubmit,
  onClose,
}: {
  recordId: string
  onSubmit: (request: OvertimeBatchRequest) => Promise<unknown>
  onClose: () => void
}) {
  const { t } = useTranslation()
  const record = useLatestOvertime(recordId)

  if (record.isPending) {
    return (
      <div
        className="flex flex-col gap-4"
        role="status"
        aria-label={t('common.loading')}
      >
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    )
  }

  if (record.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Notice variant="error" className="w-full">
          {t(getOvertimeErrorKey(record.error))}
        </Notice>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void record.refetch()}>
            {t('actions.retry')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('actions.close')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <OvertimeForm
      mode="edit"
      // Its own month and year keep their seat even when the month is full.
      original={{ year: record.data.year, month: record.data.month }}
      defaultValues={{
        employee: {
          employeeId: record.data.employeeId,
          employeeNumber: record.data.employeeNumber,
          employeeName: record.data.employeeName,
        },
        months: [record.data.month],
        year: record.data.year,
      }}
      onSubmit={onSubmit}
      onCancel={onClose}
    />
  )
}
