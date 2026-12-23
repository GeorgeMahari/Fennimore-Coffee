import { products, promotions, shops, type Rhythm } from '../content.ts'
import { DAYS, HOURS, month, toDay, weekday } from './calendar.ts'

/** Columnar order book: one entry per order, and one per item sold. */
export interface Dataset {
  orders: number
  day: Uint16Array
  shop: Uint8Array
  hour: Uint8Array
  /** Loyalty member number, 0 for guests. */
  member: Uint32Array
  /** Index of the order's first item. Has one extra entry at the end. */
  first: Uint32Array
  product: Uint8Array
  /** Price paid, in cents. */
  cents: Uint16Array
  /** Day each member joined, -1 if before the demo year. Index 0 is unused. */
  joined: Int16Array
  home: Uint8Array
}

export function random(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Share of the day's orders per hour, from 6:00 to 19:59.
const curve: Record<Rhythm, { week: number[]; weekend: number[] }> = {
  commuter: { week: [6, 16, 19, 11, 6, 5, 8, 8, 5, 5, 6, 8, 4, 1], weekend: [1, 4, 8, 11, 13, 12, 12, 11, 9, 8, 6, 4, 1, 0] },
  neighbourhood: { week: [0, 4, 9, 13, 13, 10, 12, 12, 9, 7, 6, 4, 1, 0], weekend: [0, 1, 6, 12, 17, 16, 14, 12, 9, 7, 4, 2, 0, 0] },
  campus: { week: [0, 4, 9, 12, 12, 10, 13, 12, 9, 7, 6, 4, 2, 0], weekend: [0, 0, 4, 8, 13, 15, 15, 14, 12, 9, 6, 3, 1, 0] },
  waterfront: { week: [0, 4, 8, 10, 11, 11, 13, 13, 10, 8, 6, 4, 2, 0], weekend: [0, 2, 6, 12, 20, 19, 12, 10, 8, 6, 3, 2, 0, 0] },
}
const weekShape: Record<Rhythm, number[]> = {
  commuter: [1.04, 1.09, 1.1, 1.08, 1.02, 0.7, 0.52],
  neighbourhood: [0.82, 0.84, 0.9, 0.95, 1.12, 1.62, 1.4],
  campus: [1.02, 1.08, 1.1, 1.06, 1, 0.8, 0.64],
  waterfront: [0.74, 0.77, 0.84, 0.92, 1.18, 1.95, 1.66],
}
// December to November.
const yearShape: Record<Rhythm, number[]> = {
  commuter: [1.02, 0.94, 0.98, 1.02, 1.02, 1.02, 1, 0.92, 0.86, 1.04, 1.07, 1.08],
  neighbourhood: [1.03, 0.98, 0.99, 1, 1.01, 1.02, 1, 0.99, 0.99, 1, 1, 0.99],
  campus: [0.86, 0.88, 1.06, 1.08, 1.02, 1.06, 0.94, 0.86, 0.85, 1.06, 1.1, 1.08],
  waterfront: [0.86, 0.8, 0.84, 0.93, 1.01, 1.08, 1.16, 1.2, 1.2, 1.12, 1.04, 0.98],
}
const holidays = new Set(['2025-12-25', '2026-01-01'].map(toDay))

// Baristas on shift, 6:00 to 19:59. Weekends copy a normal weekday, which is why the waterfront is short on Saturdays.
const rota: Record<Rhythm, { week: number[]; weekend: number[] }> = {
  commuter: { week: [2, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1], weekend: [1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 0] },
  neighbourhood: { week: [0, 1, 1, 2, 2, 1, 2, 2, 2, 2, 1, 1, 1, 0], weekend: [0, 1, 1, 2, 2, 2, 2, 2, 1, 1, 1, 1, 0, 0] },
  campus: { week: [0, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 0], weekend: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] },
  waterfront: { week: [0, 1, 1, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 0], weekend: [0, 1, 2, 3, 3, 3, 3, 3, 2, 2, 1, 1, 0, 0] },
}
export const baristas = (shop: number, dayOfWeek: number, hour: number) => {
  const plan = rota[shops[shop]!.rhythm]
  return (dayOfWeek > 4 ? plan.weekend : plan.week)[hour]!
}

const cumulative = (weights: number[]) => {
  let sum = 0
  return weights.map((w) => (sum += w))
}
const pick = (table: number[], r: number) => {
  const target = r * table[table.length - 1]!
  let i = 0
  while (table[i]! <= target && i < table.length - 1) i++
  return i
}

function appeal(product: (typeof products)[number], hour: number, inMonth: number) {
  const clock = hour + 6
  const part = clock < 11 ? 'morning' : clock < 15 ? 'midday' : 'afternoon'
  let w = product.weight
  if (product.peak !== 'allday') w *= product.peak === part ? 1.7 : 0.6
  if (product.category === 'lunch' && part === 'morning') w *= 0.12
  // December is 0, so 6 to 8 is summer and 9 to 11 is autumn.
  if (product.season === 'summer') w *= [0.25, 0.22, 0.3, 0.5, 0.85, 1.3, 1.9, 2.3, 2.2, 1.2, 0.6, 0.35][inMonth]!
  if (product.season === 'winter') w *= [2, 2.1, 1.8, 1.2, 0.8, 0.5, 0.25, 0.2, 0.2, 0.6, 1.3, 1.8][inMonth]!
  if (product.season === 'autumn') w *= inMonth === 9 ? 1.5 : inMonth === 10 ? 2.3 : inMonth === 11 ? 1.9 : 0.02
  return w
}

export function generate(seed = 20251201): Dataset {
  const rand = random(seed)
  const day: number[] = [], shop: number[] = [], hour: number[] = [], member: number[] = [], first: number[] = []
  const product: number[] = [], cents: number[] = []
  const joined = [-1], home = [0], leaves = [0]
  // Members who still visit, per shop. Those near the front visit more often.
  const active: number[][] = shops.map(() => [])

  const join = (shopIndex: number, on: number) => {
    const slipping = shops[shopIndex]!.drift < 0
    const oneOff = rand() < (slipping ? 0.42 : 0.3)
    const life = oneOff ? rand() * 5 : -Math.log(1 - rand()) * (slipping ? 190 : 330) + 20
    joined.push(on)
    home.push(shopIndex)
    leaves.push(on + life)
    const list = active[shopIndex]!
    const id = joined.length - 1
    const at = Math.floor(rand() * (list.length + 1))
    list.push(list[at] ?? id)
    list[at] = id
    return id
  }
  shops.forEach((s, i) => { for (let n = 0; n < s.ordersPerDay * 1.9; n++) join(i, -1) })

  const promos = promotions.map((p) => ({ ...p, a: toDay(p.from), b: toDay(p.to) }))

  // Weather and events: a slow drift around normal, so good and bad weeks come in runs.
  let mood = 0
  for (let d = 0; d < DAYS; d++) {
    mood = mood * 0.86 + (rand() - 0.5) * 0.11
    const dow = weekday(d)
    const inMonth = month(d)
    const running = promos.filter((p) => d >= p.a && d <= p.b)
    const tables = Array.from({ length: HOURS }, (_, h) => cumulative(products.map((p) => appeal(p, h, inMonth) * (running.find((r) => r.category === p.category)?.lift ?? 1))))
    const paid = products.map((p) => Math.round(p.price * 100 * (1 - (running.find((r) => r.category === p.category)?.discount ?? 0))))
    const weather = 1 + mood + (rand() - 0.5) * 0.09

    shops.forEach((s, si) => {
      const demand = s.ordersPerDay * weekShape[s.rhythm][dow]! * yearShape[s.rhythm][inMonth]! * (1 + s.drift * (d / DAYS)) * (running.length ? 1.05 : 1) * (holidays.has(d) ? 0.18 : 1)
      const count = Math.round(demand * weather * (0.94 + rand() * 0.12))
      const hours = cumulative(curve[s.rhythm][dow > 4 ? 'weekend' : 'week'])
      const list = active[si]!
      for (let n = 0; n < count; n++) {
        const h = pick(hours, rand())
        let who = 0
        if (rand() < 0.4) {
          if (rand() < 0.045) who = join(si, d)
          else {
            const at = Math.floor(list.length * rand() ** 1.5)
            who = list[at] ?? 0
            if (who && leaves[who]! < d) {
              list[at] = list[list.length - 1]!
              list.pop()
              who = 0
            }
          }
        }
        day.push(d); shop.push(si); hour.push(h); member.push(who); first.push(product.length)
        const r = rand()
        const items = r < 0.52 ? 1 : r < 0.88 ? 2 : 3
        for (let k = 0; k < items; k++) {
          const p = pick(tables[h]!, rand())
          product.push(p)
          cents.push(paid[p]!)
        }
      }
    })
  }
  first.push(product.length)
  return {
    orders: day.length, day: Uint16Array.from(day), shop: Uint8Array.from(shop), hour: Uint8Array.from(hour), member: Uint32Array.from(member),
    first: Uint32Array.from(first), product: Uint8Array.from(product), cents: Uint16Array.from(cents), joined: Int16Array.from(joined), home: Uint8Array.from(home),
  }
}
