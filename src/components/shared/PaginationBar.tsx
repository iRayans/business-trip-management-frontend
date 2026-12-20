import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatNumber } from '@/lib/format'

interface PaginationBarProps {
  /** Zero-based current page, as used by the API. */
  page: number
  size: number
  totalElements: number
  totalPages: number
  pageSizeOptions: readonly number[]
  disabled?: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

export function PaginationBar({
  page,
  size,
  totalElements,
  totalPages,
  pageSizeOptions,
  disabled = false,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  const { t } = useTranslation()
  const lastPage = Math.max(totalPages - 1, 0)
  const from = totalElements === 0 ? 0 : page * size + 1
  const to = Math.min((page + 1) * size, totalElements)
  // In RTL the "previous" direction points to the right, so icons flip with `rtl:rotate-180`.
  const iconClass = 'rtl:rotate-180'

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted-foreground" aria-live="polite">
        {t('pagination.showing', {
          from: formatNumber(from),
          to: formatNumber(to),
          total: formatNumber(totalElements),
        })}
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span id="page-size-label" className="text-muted-foreground">
            {t('pagination.rowsPerPage')}
          </span>
          <Select
            value={String(size)}
            onValueChange={(value) => onPageSizeChange(Number(value))}
            disabled={disabled}
          >
            <SelectTrigger
              size="sm"
              className="w-18"
              aria-labelledby="page-size-label"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {formatNumber(option)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={disabled || page <= 0}
            aria-label={t('pagination.first')}
            onClick={() => onPageChange(0)}
          >
            <ChevronsLeft className={iconClass} aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={disabled || page <= 0}
            aria-label={t('pagination.previous')}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className={iconClass} aria-hidden />
          </Button>
          <span
            data-slot="page-indicator"
            className="min-w-28 px-2 text-center"
          >
            {t('pagination.pageOf', {
              page: formatNumber(page + 1),
              totalPages: formatNumber(Math.max(totalPages, 1)),
            })}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={disabled || page >= lastPage}
            aria-label={t('pagination.next')}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight className={iconClass} aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={disabled || page >= lastPage}
            aria-label={t('pagination.last')}
            onClick={() => onPageChange(lastPage)}
          >
            <ChevronsRight className={iconClass} aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  )
}
