import { LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/Notice'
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
import { getOvertimeErrorKey } from '@/features/overtime/overtime-errors'
import { useDeleteOvertime } from '@/features/overtime/overtime-queries'
import type { OvertimeRecord } from '@/features/overtime/overtime-types'

interface DeleteOvertimeDialogProps {
  /** The record to delete; the dialog is closed when null. */
  record: OvertimeRecord | null
  onClose: () => void
  onDeleted: () => void
}

export function DeleteOvertimeDialog({
  record,
  onClose,
  onDeleted,
}: DeleteOvertimeDialogProps) {
  return (
    <AlertDialog
      open={record !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {record && (
        <DeleteContent
          record={record}
          onClose={onClose}
          onDeleted={onDeleted}
        />
      )}
    </AlertDialog>
  )
}

function DeleteContent({
  record,
  onClose,
  onDeleted,
}: {
  record: OvertimeRecord
  onClose: () => void
  onDeleted: () => void
}) {
  const { t } = useTranslation()
  const mutation = useDeleteOvertime()

  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{t('overtime.delete')}</AlertDialogTitle>
        <AlertDialogDescription>
          {t('overtime.deleteConfirmation', {
            name: record.employeeName,
            month: t(`overtime.months.${record.month}`),
            year: String(record.year),
          })}
        </AlertDialogDescription>
      </AlertDialogHeader>

      {mutation.isError && (
        <Notice variant="error">
          {t(getOvertimeErrorKey(mutation.error))}
        </Notice>
      )}

      <AlertDialogFooter>
        <AlertDialogCancel variant="secondary" disabled={mutation.isPending}>
          {t('actions.cancel')}
        </AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          disabled={mutation.isPending}
          onClick={(event) => {
            // Keep the dialog open until the server confirms.
            event.preventDefault()
            mutation.mutate(record.id, {
              onSuccess: () => {
                onDeleted()
                onClose()
              },
            })
          }}
        >
          {mutation.isPending ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden />
              {t('common.processing')}
            </>
          ) : (
            t('actions.delete')
          )}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  )
}
