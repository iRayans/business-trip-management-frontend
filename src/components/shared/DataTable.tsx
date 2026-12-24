import type { MouseEvent, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export interface DataTableColumn<T> {
  id: string
  header: ReactNode
  cell: (row: T) => ReactNode
  className?: string
  /**
   * Keeps clicks in this column (including portaled menus rendered by its cells)
   * from reaching `onRowClick`. Use for action columns.
   */
  stopRowClick?: boolean
}

// Clicks on these keep their own behavior and never trigger the row action.
const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, [role="button"], [role="menuitem"], [role="checkbox"]'

interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  rows: T[] | undefined
  getRowKey: (row: T) => string
  /** Accessible table name (visually hidden). */
  caption: string
  isLoading: boolean
  /** True while refreshing data that is already displayed. */
  isRefreshing?: boolean
  /** When set, the table shows this message with a retry action instead of rows. */
  errorMessage?: string
  retryLabel: string
  onRetry: () => void
  emptyMessage: string
  skeletonRows?: number
  /** Makes whole rows clickable (mouse and touch); keep a real link in the row for keyboard use. */
  onRowClick?: (row: T) => void
}

/**
 * Presentational table with loading, error and empty states. Wide tables scroll
 * inside their own container, so the page itself never overflows horizontally.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  isLoading,
  isRefreshing = false,
  errorMessage,
  retryLabel,
  onRetry,
  emptyMessage,
  skeletonRows = 10,
  onRowClick,
}: DataTableProps<T>) {
  const handleRowClick = (event: MouseEvent<HTMLTableRowElement>, row: T) => {
    if (!onRowClick) return
    const target = event.target
    // Ignore portaled content and clicks on interactive elements inside the row.
    if (!(target instanceof Element) || !event.currentTarget.contains(target)) {
      return
    }
    if (target.closest(INTERACTIVE_SELECTOR)) return
    // Selecting or copying text must not navigate.
    if (window.getSelection()?.toString()) return
    onRowClick(row)
  }

  const fullWidthRow = (content: ReactNode) => (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={columns.length} className="h-32 text-center">
        {content}
      </TableCell>
    </TableRow>
  )

  let body: ReactNode
  if (errorMessage) {
    body = fullWidthRow(
      <div role="alert" className="flex flex-col items-center gap-3">
        <p className="text-destructive">{errorMessage}</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          {retryLabel}
        </Button>
      </div>,
    )
  } else if (isLoading) {
    body = Array.from({ length: skeletonRows }, (_, index) => (
      <TableRow key={index} className="hover:bg-transparent">
        {columns.map((column) => (
          <TableCell key={column.id}>
            <Skeleton className="h-4 w-full max-w-32" />
          </TableCell>
        ))}
      </TableRow>
    ))
  } else if (!rows || rows.length === 0) {
    body = fullWidthRow(<p className="text-muted-foreground">{emptyMessage}</p>)
  } else {
    body = rows.map((row) => (
      <TableRow
        key={getRowKey(row)}
        className={onRowClick ? 'cursor-pointer' : undefined}
        onClick={onRowClick ? (event) => handleRowClick(event, row) : undefined}
      >
        {columns.map((column) => (
          <TableCell
            key={column.id}
            className={column.className}
            onClick={
              column.stopRowClick
                ? (event) => event.stopPropagation()
                : undefined
            }
          >
            {column.cell(row)}
          </TableCell>
        ))}
      </TableRow>
    ))
  }

  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-card transition-opacity',
        isRefreshing && 'opacity-70',
      )}
      aria-busy={isLoading || isRefreshing}
    >
      <Table>
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableHead key={column.id} className={column.className}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{body}</TableBody>
      </Table>
    </div>
  )
}
