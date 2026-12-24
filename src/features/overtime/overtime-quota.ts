import {
  OVERTIME_MONTHS,
  type OvertimeMonth,
} from '@/features/overtime/overtime-periods'
import type {
  OvertimeQuota,
  OvertimeQuotaMonth,
} from '@/features/overtime/overtime-types'

export type MonthAvailability = 'available' | 'full' | 'unallocated'

/** The plan's entry for `month`; a month the backend did not list has nothing allocated. */
export function getQuotaMonth(
  quota: OvertimeQuota,
  month: OvertimeMonth,
): OvertimeQuotaMonth {
  return (
    quota.months.find((entry) => entry.month === month) ?? {
      month,
      allocatedSeats: 0,
      usedSeats: 0,
      remainingSeats: 0,
    }
  )
}

/** Seats handed out to months: the annual total minus what is still unallocated. */
export function getAllocatedSeats(quota: OvertimeQuota): number {
  return quota.totalSeats - quota.unallocatedSeats
}

export function getMonthAvailability(
  entry: OvertimeQuotaMonth,
): MonthAvailability {
  if (entry.allocatedSeats <= 0) return 'unallocated'
  return entry.remainingSeats > 0 ? 'available' : 'full'
}

/** The record being edited; its own month keeps its seat even when the month is full. */
export interface OriginalPeriod {
  year: number
  month: OvertimeMonth
}

/**
 * Whether a month may be registered. Only months with a free seat qualify, and
 * only when the year has a plan. When editing, the record's original month in
 * its original year stays selectable even if it is full.
 */
export function isMonthSelectable(
  quota: OvertimeQuota,
  month: OvertimeMonth,
  original?: OriginalPeriod,
): boolean {
  if (!quota.configured) return false
  if (getQuotaMonth(quota, month).remainingSeats > 0) return true
  return original?.year === quota.year && original.month === month
}

/** Months that can currently be registered, in calendar order. */
export function getSelectableMonths(
  quota: OvertimeQuota,
  original?: OriginalPeriod,
): OvertimeMonth[] {
  return OVERTIME_MONTHS.filter((month) =>
    isMonthSelectable(quota, month, original),
  )
}
