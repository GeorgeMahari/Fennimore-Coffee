import { brand } from '../content.ts'
import { toIso } from '../data/calendar.ts'

// Intl formatters are slow to create, so each is made once.
const made = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>()
const number = (key: string, options: Intl.NumberFormatOptions) => (n: number) => {
  let f = made.get(key)
  if (!f) made.set(key, (f = new Intl.NumberFormat(brand.locale, options)))
  return (f as Intl.NumberFormat).format(n)
}
const day = (key: string, options: Intl.DateTimeFormatOptions) => (iso: string) => {
  let f = made.get(key)
  if (!f) made.set(key, (f = new Intl.DateTimeFormat(brand.locale, { ...options, timeZone: 'UTC' })))
  return (f as Intl.DateTimeFormat).format(new Date(iso))
}

const currency = { style: 'currency', currency: brand.currency } as const
export const money = number('money', { ...currency, maximumFractionDigits: 0 })
export const cents = number('cents', { ...currency, minimumFractionDigits: 2 })
export const moneyShort = number('short', { ...currency, notation: 'compact', maximumFractionDigits: 1 })
export const count = number('count', { maximumFractionDigits: 0 })
export const countShort = number('countShort', { notation: 'compact', maximumFractionDigits: 1 })
export const decimal = number('decimal', { maximumFractionDigits: 1 })
export const percent = number('percent', { style: 'percent', maximumFractionDigits: 0 })
export const percentFine = number('percentFine', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })

export const date = day('date', { day: 'numeric', month: 'short', year: 'numeric' })
export const dateShort = day('dateShort', { day: 'numeric', month: 'short' })
export const dateLong = day('dateLong', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
export const monthName = day('month', { month: 'short', year: 'numeric' })
/** Month number of the demo year, December 2025 being 0. */
export const demoMonth = (m: number) => monthName(new Date(Date.UTC(2025, 11 + m, 1)).toISOString())
export const range = (from: number, to: number) => `${date(toIso(from))} to ${date(toIso(to))}`

/** A change such as 0.07 as "7.0%". From ten times up a multiple reads better than thousands of percent. */
export const changeSize = (move: number) => (move >= 9 ? `${count(move + 1)}x` : percentFine(Math.abs(move)))

/** Hour of the day, 0 to 24. */
export const hour = (h: number) => `${h % 12 || 12}${h % 24 < 12 ? 'am' : 'pm'}`
export const hours = (from: number, to: number) => (from < 12 === to < 12 ? `${from % 12 || 12} to ${hour(to)}` : `${hour(from)} to ${hour(to)}`)
export const list = (items: string[]) => (items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
