import { beforeAll, describe, expect, it } from 'vitest'
import { shops } from '../content.ts'
import { LAST, toDay, toIso, weekday } from './calendar.ts'
import { generate, type Dataset } from './generate.ts'
import { findInsights } from './insights.ts'
import { computeView, exportRows, type Filter } from './query.ts'

let data: Dataset
beforeAll(() => { data = generate() })
const filter = (f: Partial<Filter> = {}): Filter => ({ from: LAST - 89, to: LAST, shops: [], categories: [], ...f })
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)

describe('calendar', () => {
  it('converts both ways and knows weekdays', () => {
    expect(toIso(0)).toBe('2025-12-01')
    expect(toIso(LAST)).toBe('2026-11-30')
    expect(toDay('2026-03-01')).toBe(90)
    expect(weekday(0)).toBe(0)
  })
})

describe('demo data', () => {
  it('is the same on every run', () => {
    const again = generate()
    expect(again.orders).toBe(data.orders)
    expect(sum([...again.cents])).toBe(sum([...data.cents]))
  })
  it('is busier at weekends on the waterfront and quieter at the station', () => {
    const v = computeView(data, filter({ from: 0 }))
    const perDay = (shop: string, days: number[]) => sum(days.map((d) => sum(v.heat[shops.findIndex((s) => s.id === shop)]![d]!) / v.weekdayCount[d]!)) / days.length
    expect(perDay('harbour-street', [5, 6])).toBeGreaterThan(perDay('harbour-street', [0, 1, 2]) * 1.4)
    expect(perDay('station-arcade', [5, 6])).toBeLessThan(perDay('station-arcade', [0, 1, 2]) * 0.7)
  })
})

describe('queries', () => {
  it('agree on revenue in every breakdown', () => {
    for (const f of [filter(), filter({ shops: ['old-mill'] }), filter({ categories: ['bakery', 'lunch'] }), filter({ product: 'latte' })]) {
      const v = computeView(data, f)
      expect(sum(v.daily.flat())).toBeCloseTo(v.revenue.value, 0)
      expect(sum(v.shops.map((s) => s.revenue))).toBeCloseTo(v.revenue.value, 2)
      expect(sum(v.products.map((p) => p.revenue))).toBeCloseTo(v.revenue.value, 2)
      expect(sum(v.heat.flat(2))).toBe(v.orders.value)
      expect(sum(exportRows(data, f).map((r) => Number(r[5])))).toBeCloseTo(v.revenue.value, 2)
    }
  })
  it('draw trends from whole weeks', () => {
    const v = computeView(data, filter())
    expect(v.revenue.trend).toHaveLength(12)
    expect(sum(v.revenue.trend)).toBeCloseTo(computeView(data, filter({ from: LAST - 83 })).revenue.value, 2)
  })
  it('add up when a period is split', () => {
    const parts = [filter({ from: 100, to: 149 }), filter({ from: 150, to: 199 })].map((f) => computeView(data, f).revenue.value)
    expect(sum(parts)).toBeCloseTo(computeView(data, filter({ from: 100, to: 199 })).revenue.value, 2)
  })
  it('compare with the period just before, and only if it exists', () => {
    const v = computeView(data, filter({ from: 100, to: 129 }))
    expect(v.previous).toEqual({ from: 70, to: 99 })
    expect(v.revenue.previous).toBeCloseTo(computeView(data, filter({ from: 70, to: 99 })).revenue.value, 2)
    expect(v.returning.previous).toBeCloseTo(computeView(data, filter({ from: 70, to: 99 })).returning.value, 10)
    expect(computeView(data, filter({ from: 20, to: 60 })).revenue.previous).toBeNull()
  })
  it('return zeros, not errors, for a single quiet day', () => {
    const v = computeView(data, filter({ from: 0, to: 0, product: 'pumpkin-latte', shops: ['old-mill'] }))
    expect(Number.isFinite(v.ticket.value)).toBe(true)
    expect(v.revenue.trend).toHaveLength(1)
  })
  it('keep cohort shares between 0 and 1 and leave out unfinished months', () => {
    const v = computeView(data, filter({ to: toDay('2026-08-15'), from: 100 }))
    expect(v.cohorts.at(-1)!.month).toBe(7)
    for (const c of v.cohorts) for (const k of c.kept) if (k !== null) expect(k >= 0 && k <= 1).toBe(true)
  })
})

describe('insights', () => {
  it('find the planted stories', () => {
    const found = findInsights(computeView(data, filter()), 9)
    expect(found[0]!.title).toBe('Add a barista at Harbour Street on Saturdays, 10am to 12pm')
    expect(found.some((i) => i.title.startsWith('Old Mill is down'))).toBe(true)
    expect(found.some((i) => i.id === 'promotion' && i.tone === 'good')).toBe(true)
  })
  it('never judge staffing from part of the orders', () => {
    const ids = findInsights(computeView(data, filter({ categories: ['cold'] })), 9).map((i) => i.id)
    expect(ids).not.toContain('short-staffed')
    expect(ids).not.toContain('quiet-window')
  })
  it('never print broken numbers', () => {
    for (const f of [filter(), filter({ from: 0 }), filter({ from: LAST, to: LAST }), filter({ shops: ['old-mill'], from: 3, to: 9 }), filter({ product: 'espresso' })])
      for (const i of findInsights(computeView(data, f), 9)) expect(i.title + i.detail + i.evidence).not.toMatch(/NaN|Infinity|undefined/)
  })
})
