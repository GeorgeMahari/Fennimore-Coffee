import { shops } from '../content.ts'
import { MONTHS, month } from './calendar.ts'
import type { Dataset } from './generate.ts'
import { computeView } from './query.ts'

export interface LandingFigures {
  /** Revenue per shop and month. */
  skyline: number[][]
  /** Average Saturday at the waterfront shop: orders and revenue per hour. */
  saturday: { orders: number[]; revenue: number }
}

export function landingFigures(data: Dataset): LandingFigures {
  const skyline = shops.map(() => new Array<number>(MONTHS).fill(0))
  for (let o = 0; o < data.orders; o++) for (let l = data.first[o]!; l < data.first[o + 1]!; l++) skyline[data.shop[o]!]![month(data.day[o]!)]! += data.cents[l]! / 100
  const i = Math.max(0, shops.findIndex((s) => s.rhythm === 'waterfront'))
  const v = computeView(data, { from: 0, to: 364, shops: [shops[i]!.id], categories: [] })
  const orders = v.heat[i]![5]!.map((n) => Math.round(n / v.weekdayCount[5]!))
  return { skyline: skyline.map((s) => s.map(Math.round)), saturday: { orders, revenue: Math.round(orders.reduce((a, b) => a + b, 0) * v.ticket.value) } }
}
