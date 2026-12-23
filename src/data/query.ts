import { categories, products, promotions, shops } from '../content.ts'
import { HOURS, isMonthEnd, month, toDay, toIso, weekday } from './calendar.ts'
import { baristas, type Dataset } from './generate.ts'

export interface Filter {
  /** Day numbers, both included. */
  from: number
  to: number
  /** Shop ids. Empty means all. */
  shops: string[]
  /** Category ids. Empty means all. */
  categories: string[]
  /** Restricts everything to one product. */
  product?: string
}

export interface Measure { value: number; previous: number | null; trend: number[] }

export interface View {
  filter: Filter
  previous: { from: number; to: number } | null
  revenue: Measure
  orders: Measure
  ticket: Measure
  returning: Measure
  units: Measure
  /** Revenue per day, per shop (in the order of the shops list). */
  daily: number[][]
  /** Total revenue per day of the previous period. */
  dailyBefore: number[] | null
  shops: { id: string; revenue: number; orders: number; before: number | null }[]
  products: { id: string; revenue: number; units: number; before: number | null }[]
  /** Orders per shop, weekday and hour, summed over the period. */
  heat: number[][][]
  /** How many times each weekday occurs in the period. */
  weekdayCount: number[]
  /** Barista-hours per shop, weekday and hour, for one week. */
  staff: number[][][]
  /** Average revenue per hour of an average day. */
  hours: number[]
  cohorts: { month: number; size: number; kept: (number | null)[] }[]
  promos: { name: string; category: string; from: number; to: number; revenue: number; usual: number; discount: number }[]
  basket: { drinkOnly: number; withFood: number; foodShare: number }
  /** Products bought in the same order, strongest first. Only for a single product. */
  together: { id: string; share: number }[]
}

const grid = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i))

/** Every figure on a page comes from this one pass, so they always agree. */
export function computeView(data: Dataset, filter: Filter): View {
  const { from, to } = filter
  const days = to - from + 1
  const prevFrom = from - days
  const hasPrevious = prevFrom >= 0
  const shopOn = shops.map((s) => !filter.shops.length || filter.shops.includes(s.id))
  const productOn = products.map((p) => (filter.product ? p.id === filter.product : !filter.categories.length || filter.categories.includes(p.category)))
  const isFood = products.map((p) => p.category === 'bakery' || p.category === 'lunch')

  // Trend points cover single days, or whole weeks so that weekends never make a trend jump. They end on the last day.
  const size = days <= 31 ? 1 : 7 * Math.ceil(days / 91)
  const TREND = Math.floor(days / size)
  const slot = (d: number) => TREND - 1 - Math.floor((to - d) / size)
  const daily = shops.map(() => new Array<number>(days).fill(0))
  const dailyBefore = new Array<number>(days).fill(0)
  const now = { cents: 0, orders: 0, units: 0 }
  const before = { cents: 0, orders: 0, units: 0 }
  const trend = { cents: grid(TREND, () => 0), orders: grid(TREND, () => 0), units: grid(TREND, () => 0) }
  const byShop = shops.map(() => ({ cents: 0, orders: 0, before: 0 }))
  const byProduct = products.map(() => ({ cents: 0, units: 0, before: 0 }))
  const heat = shops.map(() => grid(7, () => new Array<number>(HOURS).fill(0)))
  const hours = new Array<number>(HOURS).fill(0)
  const together = products.map(() => 0)
  const basket = { drink: 0, drinkCents: 0, food: 0, foodCents: 0 }
  const members = data.joined.length
  const visits = new Uint16Array(members), visitsBefore = new Uint16Array(members)
  const slotVisits = new Uint16Array(members * TREND)
  const months = new Uint16Array(members)

  // Same weekdays in the three weeks before each promotion, as the "usual" level.
  const promos = promotions.map((p, i) => ({ i, a: toDay(p.from), b: toDay(p.to), cents: 0, usual: 0 }))
    .filter((p) => p.a >= from && p.b <= to && p.a >= 21 && !filter.product && products.some((x, n) => productOn[n] && x.category === promotions[p.i]!.category))

  for (let o = 0; o < data.orders; o++) {
    const s = data.shop[o]!
    if (!shopOn[s]) continue
    const d = data.day[o]!
    if (d > to) break
    let sum = 0, units = 0, food = false
    const end = data.first[o + 1]!
    for (let l = data.first[o]!; l < end; l++) {
      const p = data.product[l]!
      if (!productOn[p]) continue
      const c = data.cents[l]!
      sum += c
      units++
      if (isFood[p]) food = true
      if (d >= from) { byProduct[p]!.cents += c; byProduct[p]!.units++ }
      else if (d >= prevFrom) byProduct[p]!.before += c
      for (const promo of promos) {
        if (promotions[promo.i]!.category !== products[p]!.category) continue
        if (d >= promo.a && d <= promo.b) promo.cents += c
        else if (d >= promo.a - 21 && d < promo.a) promo.usual += c
      }
    }
    if (!units) continue
    const who = data.member[o]!
    if (who) months[who]! |= 1 << month(d)
    if (d >= from) {
      now.cents += sum; now.orders++; now.units += units
      const t = slot(d)
      if (t >= 0) { trend.cents[t]! += sum; trend.orders[t]! += 1; trend.units[t]! += units; if (who) slotVisits[who * TREND + t]! += 1 }
      daily[s]![d - from]! += sum / 100
      byShop[s]!.cents += sum; byShop[s]!.orders++
      const h = data.hour[o]!
      heat[s]![weekday(d)]![h]! += 1
      hours[h]! += sum / 100 / days
      if (who) visits[who]! += 1
      if (food) { basket.food++; basket.foodCents += sum } else { basket.drink++; basket.drinkCents += sum }
      if (filter.product) {
        const seen = new Set<number>()
        for (let l = data.first[o]!; l < end; l++) if (!productOn[data.product[l]!]) seen.add(data.product[l]!)
        seen.forEach((p) => { together[p]! += 1 })
      }
    } else if (d >= prevFrom) {
      before.cents += sum; before.orders++; before.units += units
      if (hasPrevious) dailyBefore[d - prevFrom]! += sum / 100
      byShop[s]!.before += sum
      if (who) visitsBefore[who]! += 1
    }
  }

  /** Members who came at least twice, as a share of members who came at all. */
  const returnRate = (count: ArrayLike<number>, offset = 0, step = 1) => {
    let any = 0, again = 0
    for (let i = offset; i < count.length; i += step) { if (count[i]! > 0) any++; if (count[i]! > 1) again++ }
    return any ? again / any : 0
  }
  const prev = (n: number) => (hasPrevious ? n : null)

  const lastFull = isMonthEnd(to) ? month(to) : month(to) - 1
  const cohorts = grid(lastFull + 1, (m) => ({ month: m, size: 0, kept: [] as (number | null)[] }))
  const kept = cohorts.map(() => new Array<number>(12).fill(0))
  for (let i = 1; i < members; i++) {
    const at = data.joined[i]!
    if (at < 0 || at > to || !shopOn[data.home[i]!]) continue
    const c = cohorts[month(at)]
    if (!c) continue
    c.size++
    for (let k = 1; c.month + k <= lastFull; k++) if (months[i]! & (1 << (c.month + k))) kept[c.month]![k]! += 1
  }
  cohorts.forEach((c) => { c.kept = grid(11, (k) => (c.month + k + 1 <= lastFull && c.size ? kept[c.month]![k + 1]! / c.size : null)) })

  const weekdayCount = new Array<number>(7).fill(0)
  for (let d = from; d <= to; d++) weekdayCount[weekday(d)]! += 1

  return {
    filter,
    previous: hasPrevious ? { from: prevFrom, to: from - 1 } : null,
    revenue: { value: now.cents / 100, previous: prev(before.cents / 100), trend: trend.cents.map((c) => c / 100) },
    orders: { value: now.orders, previous: prev(before.orders), trend: trend.orders },
    ticket: { value: now.orders ? now.cents / 100 / now.orders : 0, previous: before.orders ? prev(before.cents / 100 / before.orders) : null, trend: trend.cents.map((c, i) => (trend.orders[i] ? c / 100 / trend.orders[i]! : 0)) },
    returning: { value: returnRate(visits), previous: prev(returnRate(visitsBefore)), trend: grid(TREND, (i) => returnRate(slotVisits, i, TREND)) },
    units: { value: now.units, previous: prev(before.units), trend: trend.units },
    daily: daily.map((list) => list.map((n) => Math.round(n * 100) / 100)),
    dailyBefore: hasPrevious ? dailyBefore.map((n) => Math.round(n * 100) / 100) : null,
    shops: shops.map((s, i) => ({ id: s.id, revenue: byShop[i]!.cents / 100, orders: byShop[i]!.orders, before: prev(byShop[i]!.before / 100) })).filter((_, i) => shopOn[i]),
    products: products.map((p, i) => ({ id: p.id, revenue: byProduct[i]!.cents / 100, units: byProduct[i]!.units, before: prev(byProduct[i]!.before / 100) })).filter((_, i) => productOn[i]).sort((a, b) => b.revenue - a.revenue),
    heat,
    weekdayCount,
    staff: shops.map((_, s) => grid(7, (d) => grid(HOURS, (h) => baristas(s, d, h)))),
    hours: hours.map((n) => Math.round(n * 100) / 100),
    cohorts,
    promos: promos.map((p) => {
      const promo = promotions[p.i]!
      return { name: promo.name, category: promo.category, from: p.a, to: p.b, discount: promo.discount, revenue: p.cents / 100, usual: ((p.usual / 100) * (p.b - p.a + 1)) / 21 }
    }),
    basket: { drinkOnly: basket.drink ? basket.drinkCents / 100 / basket.drink : 0, withFood: basket.food ? basket.foodCents / 100 / basket.food : 0, foodShare: now.orders ? basket.food / now.orders : 0 },
    together: filter.product && now.orders ? together.map((n, i) => ({ id: products[i]!.id, share: n / now.orders })).filter((x) => x.share > 0).sort((a, b) => b.share - a.share).slice(0, 5) : [],
  }
}

/** Adds up the shops that match the filter: average orders per hour for one weekday and hour. */
export const ordersPerHour = (view: View, dow: number, hour: number) =>
  view.weekdayCount[dow] ? view.heat.reduce((sum, shop) => sum + shop[dow]![hour]!, 0) / view.weekdayCount[dow]! : 0

/** One line per day, shop and product, for the CSV download. */
export function exportRows(data: Dataset, filter: Filter): (string | number)[][] {
  const shopOn = shops.map((s) => !filter.shops.length || filter.shops.includes(s.id))
  const productOn = products.map((p) => (filter.product ? p.id === filter.product : !filter.categories.length || filter.categories.includes(p.category)))
  const sums = new Map<number, { units: number; cents: number }>()
  for (let o = 0; o < data.orders; o++) {
    const d = data.day[o]!, s = data.shop[o]!
    if (d < filter.from || d > filter.to || !shopOn[s]) continue
    for (let l = data.first[o]!; l < data.first[o + 1]!; l++) {
      const p = data.product[l]!
      if (!productOn[p]) continue
      const key = (d * shops.length + s) * products.length + p
      const row = sums.get(key)
      if (row) { row.units++; row.cents += data.cents[l]! } else sums.set(key, { units: 1, cents: data.cents[l]! })
    }
  }
  
  return [...sums].sort((a, b) => a[0] - b[0]).map(([key, { units, cents }]) => {
    const p = products[key % products.length]!
    const rest = Math.floor(key / products.length)
    return [toIso(Math.floor(rest / shops.length)), shops[rest % shops.length]!.name, categories.find((c) => c.id === p.category)!.name, p.name, units, (cents / 100).toFixed(2)]
  })
}
