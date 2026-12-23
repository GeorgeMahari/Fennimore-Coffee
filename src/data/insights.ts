import { categories, products, shops, staff as people } from '../content.ts'
import { cents, count, decimal, hours as hourRange, money, percent } from '../lib/format.ts'
import { HOURS, OPEN, weekdays } from './calendar.ts'
import type { View } from './query.ts'

export interface Insight {
  id: string
  tone: 'act' | 'watch' | 'good'
  title: string
  detail: string
  /** The figures behind the finding. */
  evidence: string
  link?: { label: string; to: string; filter?: { shops?: string[]; categories?: string[]; from?: number; to?: number } }
  /** How strongly the finding stands out, for ranking. */
  score: number
}

type Rule = (view: View) => Insight | null

const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? id
/** With only some items selected, orders no longer describe the whole workload. */
const partial = (view: View) => view.filter.categories.length > 0 || view.filter.product !== undefined

/** Orders per staff hour in every two-hour window, with each shop's own average. */
function staffing(view: View) {
  return view.shops.flatMap(({ id }) => {
    const s = shops.findIndex((x) => x.id === id)
    const at = (d: number, h: number) => ({ orders: view.heat[s]![d]![h]! / view.weekdayCount[d]!, staff: view.staff[s]![d]![h]! })
    let orders = 0, staff = 0
    const windows: { day: number; from: number; load: number; baristas: number; orders: number }[] = []
    for (let d = 0; d < 7; d++) {
      if (!view.weekdayCount[d]) continue
      for (let h = 0; h < HOURS; h++) {
        const a = at(d, h)
        if (!a.staff) continue
        orders += a.orders
        staff += a.staff
        const b = h < HOURS - 1 ? at(d, h + 1) : null
        if (b?.staff) windows.push({ day: d, from: h + OPEN, load: (a.orders + b.orders) / (a.staff + b.staff), baristas: a.staff + b.staff, orders: a.orders + b.orders })
      }
    }
    return windows.map((w) => ({ ...w, id, average: orders / staff }))
  })
}

const shortStaffed: Rule = (view) => {
  if (partial(view)) return null
  const top = staffing(view).sort((a, b) => b.load - a.load)[0]
  if (!top || top.load < top.average * 1.5) return null
  return {
    id: 'short-staffed', tone: 'act', score: 10,
    title: `Add ${people.a} at ${shopName(top.id)} on ${weekdays[top.day]}s, ${hourRange(top.from, top.from + 2)}`,
    detail: `It is the hardest two hours of the week: ${count(top.load)} orders per ${people.one}-hour, against ${count(top.average)} on average at this shop. One more person would bring it down to ${count(top.orders / (top.baristas + 2))}.`,
    evidence: `${count(top.orders)} orders in two hours, ${decimal(top.baristas / 2)} ${people.many} on shift`,
    link: { label: `Open ${shopName(top.id)}`, to: `/app/locations/${top.id}/` },
  }
}

const slippingShop: Rule = (view) => {
  const moves = view.shops.flatMap((s) => (s.before ? [{ id: s.id, revenue: s.revenue, before: s.before, move: s.revenue / s.before - 1 }] : []))
  const worst = moves.toSorted((a, b) => a.move - b.move)[0]
  if (!worst || worst.move > -0.05) return null
  const grew = moves.filter((s) => s.move > 0).length
  const context = moves.length === 1 ? 'Compare it with the other shops to see whether it is local or seasonal.'
    : grew ? `${grew === 1 ? 'Another shop' : `${['', '', 'Two', 'Three'][grew] ?? grew} other shops`} grew in the same weeks, so look at this shop before blaming the season.`
      : 'The other shops fell too, so the season may explain part of it.'
  return {
    id: 'slipping-shop', tone: 'watch', score: 6 + Math.min(3, -worst.move * 20),
    title: `${shopName(worst.id)} is down ${percent(-worst.move)}`,
    detail: `It took ${money(worst.before - worst.revenue)} less than in the period before. ${context}`,
    evidence: `${money(worst.revenue)} now, ${money(worst.before)} before`,
    link: { label: `Open ${shopName(worst.id)}`, to: `/app/locations/${worst.id}/` },
  }
}

const promotion: Rule = (view) => {
  const best = view.promos.filter((p) => p.usual > 0).toSorted((a, b) => b.revenue / b.usual - a.revenue / a.usual)[0]
  if (!best) return null
  const lift = best.revenue / best.usual - 1
  if (Math.abs(lift) < 0.1) return null
  const category = categories.find((c) => c.id === best.category)?.name ?? best.category
  return {
    id: 'promotion', tone: lift > 0 ? 'good' : 'watch', score: 5 + Math.min(3, Math.abs(lift) * 4),
    title: lift > 0 ? `${best.name} raised sales, even after the discount` : `${best.name} did not earn back its discount`,
    detail: `${category} revenue was ${percent(Math.abs(lift))} ${lift > 0 ? 'higher' : 'lower'} than in the three weeks before, with prices cut by ${percent(best.discount)}. Check the margin before repeating it.`,
    evidence: `${money(best.revenue)} during, ${money(best.usual)} usual for the same number of days`,
    link: { label: 'See those dates', to: '/app/', filter: { categories: [best.category], from: best.from, to: best.to } },
  }
}

const risingProduct: Rule = (view) => {
  if (view.filter.product) return null
  const total = view.products.reduce((sum, p) => sum + p.revenue, 0)
  const best = view.products.flatMap((p) => (p.before && p.revenue > total * 0.03 ? [{ id: p.id, revenue: p.revenue, before: p.before, gain: p.revenue - p.before }] : [])).sort((a, b) => b.gain - a.gain)[0]
  if (!best || best.gain < best.before * 0.1) return null
  const product = products.find((p) => p.id === best.id)
  if (!product) return null
  return {
    id: 'rising-product', tone: 'good', score: 4 + Math.min(3, (best.gain / best.before) * 2),
    title: product.season ? `${product.name} is carrying the season` : `${product.name} added the most revenue`,
    detail: `It brought in ${money(best.gain)} more than in the period before${product.season ? ', when it was out of season. Plan stock and a follow-up for when demand drops again.' : '. Keep it easy to find on the menu.'}`,
    evidence: `${money(best.revenue)} now, ${money(best.before)} before`,
    link: { label: `Open ${product.name}`, to: `/app/products/${best.id}/` },
  }
}

const basket: Rule = (view) => {
  const { drinkOnly, withFood, foodShare } = view.basket
  if (partial(view) || !drinkOnly || withFood < drinkOnly * 1.1) return null
  return {
    id: 'basket', tone: 'act', score: 5,
    title: 'Food lifts the average order',
    detail: `Orders with something to eat are worth ${cents(withFood - drinkOnly)} more, but only ${percent(foodShare)} of orders include food. The till is a good place to offer it.`,
    evidence: `${cents(withFood)} with food, ${cents(drinkOnly)} without`,
    link: { label: 'See food sales', to: '/app/', filter: { categories: ['bakery', 'lunch'] } },
  }
}

const quietWindow: Rule = (view) => {
  if (partial(view)) return null
  const low = staffing(view).filter((w) => w.baristas >= 4).sort((a, b) => a.load / a.average - b.load / b.average)[0]
  if (!low || low.load > low.average * 0.75) return null
  return {
    id: 'quiet-window', tone: 'watch', score: 3.5,
    title: `${shopName(low.id)} has spare hands on ${weekdays[low.day]}s, ${hourRange(low.from, low.from + 2)}`,
    detail: `Each ${people.one} handles ${count(low.load)} orders an hour, against ${count(low.average)} on average. Use the time for prep, or move a shift to a busier window.`,
    evidence: `${count(low.orders)} orders in two hours, ${decimal(low.baristas / 2)} ${people.many} on shift`,
    link: { label: `Open ${shopName(low.id)}`, to: `/app/locations/${low.id}/` },
  }
}

const loyalty: Rule = (view) => {
  const known = view.cohorts.filter((c) => c.kept[0] !== null && c.kept[1] !== null && c.size >= 20)
  if (known.length < 2 || partial(view)) return null
  const share = (k: number) => known.reduce((sum, c) => sum + (c.kept[k] ?? 0) * c.size, 0) / known.reduce((sum, c) => sum + c.size, 0)
  return {
    id: 'loyalty', tone: 'watch', score: 3,
    title: `${percent(1 - share(0))} of new members do not return the next month`,
    detail: `A month later the loss is much smaller: ${percent(share(1))} are still visiting. The gap is right after joining, so that is where a second-visit offer would count.`,
    evidence: `${percent(share(0))} visit in month one, ${percent(share(1))} in month two`,
  }
}

const rules = [shortStaffed, slippingShop, promotion, risingProduct, basket, quietWindow, loyalty]

export function findInsights(view: View, limit = 4): Insight[] {
  if (!view.orders.value) return []
  return rules.flatMap((rule) => rule(view) ?? []).sort((a, b) => b.score - a.score).slice(0, limit)
}
