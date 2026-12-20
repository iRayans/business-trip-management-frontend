import type { ReactNode } from 'react'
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
}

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
}: DataTableProps<T>) {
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
      <TableRow key={getRowKey(row)}>
        {columns.map((column) => (
          <TableCell key={column.id} className={column.className}>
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
