/** The demo year is fixed, so a shared link always shows the same numbers. */
export const FIRST_DAY = '2025-12-01'
export const DAYS = 365
export const LAST = DAYS - 1
export const MONTHS = 12
/** First hour of trade and number of hours shown: 6:00 to 20:00. */
export const OPEN = 6
export const HOURS = 14

const MS = 86_400_000
const start = Date.parse(FIRST_DAY)

export const toIso = (day: number) => new Date(start + day * MS).toISOString().slice(0, 10)
export const toDay = (iso: string) => Math.round((Date.parse(iso) - start) / MS)
// Looked up hundreds of thousands of times per query, so worked out once.
const dates = Array.from({ length: DAYS + 1 }, (_, d) => new Date(start + d * MS))
const weekdayOf = Uint8Array.from(dates, (d) => (d.getUTCDay() + 6) % 7)
const monthOf = Uint8Array.from(dates, (d) => (d.getUTCFullYear() - 2025) * 12 + d.getUTCMonth() - 11)
/** Monday is 0. */
export const weekday = (day: number) => weekdayOf[day]!
/** December 2025 is 0. */
export const month = (day: number) => monthOf[day]!
export const isMonthEnd = (day: number) => month(day + 1) !== month(day)
export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
