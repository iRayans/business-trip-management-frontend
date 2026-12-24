import { getTodayInRiyadh } from '@/lib/dates'

/** Gregorian month numbers; the names come from `overtime.months.<n>`. */
export const OVERTIME_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

export type OvertimeMonth = (typeof OVERTIME_MONTHS)[number]

/** Selectable years: this many future years and past years around the current one. */
const YEARS_AHEAD = 5
const YEARS_BACK = 9

/** The current month and year in the Saudi business time zone. */
export function getCurrentPeriod(): { year: number; month: OvertimeMonth } {
  const today = getTodayInRiyadh()
  const month = Number(today.slice(5, 7))
  return {
    year: Number(today.slice(0, 4)),
    month:
      OVERTIME_MONTHS.find((value) => value === month) ?? OVERTIME_MONTHS[0],
  }
}

/**
 * Years offered by the selectors, latest first. `extra` keeps a year that is
 * already in use (a stored record or a URL filter) selectable even when it
 * falls outside the range.
 */
export function getYearOptions(currentYear: number, extra?: number): number[] {
  const years = Array.from(
    { length: YEARS_AHEAD + YEARS_BACK + 1 },
    (_, index) => currentYear + YEARS_AHEAD - index,
  )
  if (extra !== undefined && !years.includes(extra)) {
    years.push(extra)
    years.sort((a, b) => b - a)
  }
  return years
}

/** A four-digit year from a URL parameter, or undefined when absent or malformed. */
export function parseYearParam(value: string | null): number | undefined {
  return value !== null && /^[1-9][0-9]{3}$/.test(value)
    ? Number(value)
    : undefined
}
