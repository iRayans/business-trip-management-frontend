const BUSINESS_TIME_ZONE = 'Asia/Riyadh'

const DATE_ONLY_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/

// `en-CA` is used only to obtain ASCII digits in year-month-day order.
const businessDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Today's date in the Saudi business time zone as `YYYY-MM-DD` (never via UTC). */
export function getTodayInRiyadh(now: Date = new Date()): string {
  const parts = businessDateFormatter.formatToParts(now)
  const part = (type: 'year' | 'month' | 'day') =>
    parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

/** True for an existing Gregorian calendar date written as `YYYY-MM-DD`. */
export function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}
