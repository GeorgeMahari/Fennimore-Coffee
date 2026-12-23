import { categories, shops } from '../content.ts'
import { LAST, toDay, toIso } from '../data/calendar.ts'
import type { Filter } from '../data/query.ts'

/** Filters live in the address, so any view can be shared or bookmarked. */
export const presets = [
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
  { days: 180, label: 'Last 180 days' },
  { days: 365, label: 'Full year' },
] as const
const DEFAULT = 90

const pickKnown = (value: string | null, known: { id: string }[]) => {
  const ids = (value ?? '').split(',')
  const found = known.filter((k) => ids.includes(k.id)).map((k) => k.id)
  return found.length === known.length ? [] : found
}

export function readFilter(search: string): Filter {
  const q = new URLSearchParams(search)
  const isDate = (s: string | null): s is string => !!s && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s))
  const from = q.get('from'), to = q.get('to')
  let period = { from: LAST - DEFAULT + 1, to: LAST }
  const days = Number(q.get('days'))
  if (presets.some((p) => p.days === days)) period = { from: LAST - days + 1, to: LAST }
  else if (isDate(from) && isDate(to)) {
    const a = Math.min(LAST, Math.max(0, toDay(from))), b = Math.min(LAST, Math.max(0, toDay(to)))
    period = { from: Math.min(a, b), to: Math.max(a, b) }
  }
  return { ...period, shops: pickKnown(q.get('shops'), shops), categories: pickKnown(q.get('categories'), categories) }
}

export function writeFilter(f: Pick<Filter, 'from' | 'to' | 'shops' | 'categories'>): string {
  const parts: string[] = []
  const days = f.to - f.from + 1
  if (f.to !== LAST || !presets.some((p) => p.days === days)) parts.push(`from=${toIso(f.from)}`, `to=${toIso(f.to)}`)
  else if (days !== DEFAULT) parts.push(`days=${days}`)
  if (f.shops.length && f.shops.length < shops.length) parts.push(`shops=${f.shops.join(',')}`)
  if (f.categories.length && f.categories.length < categories.length) parts.push(`categories=${f.categories.join(',')}`)
  return parts.length ? `?${parts.join('&')}` : ''
}
