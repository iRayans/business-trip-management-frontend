import {
  Eye,
  FileDown,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconActionButton } from '@/components/shared/IconActionButton'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { Trip } from '@/features/trips/trip-types'

interface TripRowActionsProps {
  trip: Trip
  onEdit: () => void
  onExportPdf: () => void
  /** True while this trip's PDF is being generated. */
  isExportingThis: boolean
  /** True while any trip's PDF is being generated (one export at a time). */
  isExporting: boolean
}

/**
 * View (and edit, for scheduled trips) stay visible; the PDF export of a
 * completed trip lives in the "…" menu.
 */
export function TripRowActions({
  trip,
  onEdit,
  onExportPdf,
  isExportingThis,
  isExporting,
}: TripRowActionsProps) {
  const { t } = useTranslation()
  const menuLabel = isExportingThis
    ? t('common.processing')
    : t('accessibility.openActions')

  return (
    <div className="flex items-center gap-1">
      <IconActionButton
        icon={Eye}
        label={t('actions.viewDetails')}
        to={`/trips/${encodeURIComponent(trip.id)}`}
      />
      {trip.status === 'SCHEDULED' && (
        <IconActionButton
          icon={Pencil}
          label={t('actions.edit')}
          onClick={onEdit}
        />
      )}
      {trip.status === 'COMPLETED' && (
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={menuLabel}
                  aria-busy={isExportingThis}
                >
                  {isExportingThis ? (
                    <LoaderCircle className="animate-spin" aria-hidden />
                  ) : (
                    <MoreHorizontal aria-hidden />
                  )}
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>{menuLabel}</TooltipContent>
          </Tooltip>
          <DropdownMenuContent>
            <DropdownMenuItem disabled={isExporting} onSelect={onExportPdf}>
              <FileDown aria-hidden />
              {t('actions.exportPdf')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
