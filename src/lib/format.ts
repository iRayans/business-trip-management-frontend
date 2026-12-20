// Gregorian calendar and Western digits (0-9), per AGENTS.md.
const LOCALE = 'ar-u-ca-gregory-nu-latn'

const numberFormatter = new Intl.NumberFormat(LOCALE)

// Date-only API values (YYYY-MM-DD) are formatted as calendar dates in UTC,
// so no timezone conversion can shift the day.
const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'UTC',
})

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

/**
 * Formats a date-only API value as DD/MM/YYYY (Gregorian, Western digits).
 * The parts are joined explicitly: the Arabic locale inserts directional marks
 * between them, which scramble the order when shown inside an LTR isolate.
 */
export function formatDate(dateOnly: string): string {
  const parts = dateFormatter.formatToParts(new Date(`${dateOnly}T00:00:00Z`))
  const part = (type: 'day' | 'month' | 'year') =>
    parts.find((item) => item.type === type)?.value ?? ''
  return `${part('day')}/${part('month')}/${part('year')}`
}
