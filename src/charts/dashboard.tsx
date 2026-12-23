import type { EChartsCoreOption } from 'echarts/core'
import { useCallback, useMemo, useState } from 'react'
import { categories, colors, products, shops } from '../content'
import { HOURS, OPEN, toIso, weekdays } from '../data/calendar'
import { ordersPerHour, type View } from '../data/query'
import { writeFilter } from '../lib/filters'
import { changeSize, count, dateLong, dateShort, decimal, demoMonth, hour, hours, list, money, moneyShort, percent, range } from '../lib/format'
import { navigate, usePlace } from '../lib/router'
import { Chart, type Look } from './Chart'
import { axisText, frame, pointer, quietAxis, ramp, shopColor, tip, tooltip, valueAxis, valueLabel } from './style'

interface Props { view: View; stale: boolean; className?: string }

export function caption({ filter }: View) {
  const what = filter.product ? products.find((p) => p.id === filter.product)!.name : filter.categories.length ? list(categories.filter((c) => filter.categories.includes(c.id)).map((c) => c.name)) : 'All categories'
  return `${range(filter.from, filter.to)}. ${filter.shops.length ? list(shops.filter((s) => filter.shops.includes(s.id)).map((s) => s.name)) : 'All shops'}. ${what}.`
}
const signed = (now: number, before: number | null) => (before ? `${now >= before ? '+' : '-'}${changeSize(now / before - 1)}` : 'n/a')
const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? id
const productName = (id: string) => products.find((p) => p.id === id)?.name ?? id

export const Segments = <T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; name: string }[]; value: T; onChange: (v: T) => void }) => (
  <div role="group" aria-label={label} className="relative inline-grid auto-cols-fr grid-flow-col rounded-control bg-sunk p-1" style={{ '--i': options.findIndex((o) => o.id === value), '--n': options.length } as React.CSSProperties}>
    <span aria-hidden="true" className="absolute inset-y-1 left-1 w-[calc((100%-.5rem)/var(--n))] translate-x-[calc(var(--i)*100%)] rounded-[4px] bg-panel shadow-sm transition-transform duration-200 ease-out" />
    {options.map((o) => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => { onChange(o.id) }} className={`relative min-h-9 px-3.5 text-[.9375rem] ${o.id === value ? 'font-semibold' : 'text-soft hover:text-ink'}`}>{o.name}</button>)}
  </div>
)

const Key = ({ items }: { items: { name: string; color: string }[] }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">{items.map((i) => <li key={i.name} className="flex items-center gap-1.5"><span aria-hidden="true" className="h-[3px] w-4 rounded-full" style={{ background: i.color }} />{i.name}</li>)}</ul>
)

export function RevenueChart({ view, stale, className }: Props) {
  const { path } = usePlace()
  const { from, to } = view.filter
  const [mode, setMode] = useState<'total' | 'shops'>('total')
  const [zoom, setZoom] = useState<{ view: View; a: number; b: number } | null>(null)
  const several = view.shops.length > 1
  const byShop = several && mode === 'shops'
  // Long periods are drawn as weekly averages per day, so an incomplete week never looks like a drop.
  const step = to - from + 1 > 120 ? 7 : 1
  const points = useMemo(() => {
    const n = Math.ceil((to - from + 1) / step)
    const mean = (values: number[], i: number) => { const part = values.slice(i * step, (i + 1) * step); return part.reduce((a, b) => a + b, 0) / part.length }
    const total = view.daily[0]!.map((_, d) => view.daily.reduce((sum, s) => sum + s[d]!, 0))
    const each = (values: number[]) => Array.from({ length: n }, (_, i) => Math.round(mean(values, i)))
    return { days: Array.from({ length: n }, (_, i) => from + i * step), total: each(total), before: view.dailyBefore && each(view.dailyBefore), shops: view.shops.map((s) => ({ id: s.id, values: each(view.daily[shops.findIndex((x) => x.id === s.id)]!) })) }
  }, [view, from, to, step])
  const label = useCallback((i: number) => { const d = points.days[i]!; return step === 1 ? dateLong(toIso(d)) : `${dateShort(toIso(d))} to ${dateShort(toIso(Math.min(to, d + 6)))}, per day` }, [points, step, to])

  const option = useCallback(({ theme }: Look): EChartsCoreOption => {
    const c = colors[theme]
    const line = (id: string, name: string, data: number[], color: string, more = {}) => ({ id, name, type: 'line', data, showSymbol: points.days.length < 3, symbolSize: 8, lineStyle: { width: 2, color, join: 'round', cap: 'round' }, itemStyle: { color, borderColor: c.panel, borderWidth: 2 }, emphasis: { disabled: false, lineStyle: { width: 2 } }, universalTransition: true, ...more })
    return {
      grid: frame({ bottom: 58 }),
      xAxis: { ...quietAxis(theme), type: 'category', boundaryGap: false, data: points.days.map((d) => dateShort(toIso(d))), axisLabel: { ...axisText(theme), hideOverlap: true, alignMinLabel: 'left', alignMaxLabel: 'right' } },
      yAxis: { ...valueAxis(theme), axisLabel: { ...axisText(theme), formatter: moneyShort } },
      dataZoom: [
        { type: 'slider', start: 0, end: 100, height: 28, bottom: 4, left: 8, right: 14, borderColor: 'transparent', backgroundColor: c.sunk, fillerColor: `${c.action}26`, dataBackground: { lineStyle: { color: c.muted }, areaStyle: { color: c.line, opacity: 1 } }, selectedDataBackground: { lineStyle: { color: c.action }, areaStyle: { color: c.action, opacity: 0.15 } }, handleSize: '110%', handleStyle: { color: c.panel, borderColor: c.edge }, moveHandleSize: 0, showDetail: false, brushSelect: true, brushStyle: { color: `${c.action}33` } },
        { type: 'inside', start: 0, end: 100, zoomOnMouseWheel: 'ctrl', moveOnMouseMove: false, moveOnMouseWheel: false },
      ],
      tooltip: { ...tooltip(theme), trigger: 'axis', axisPointer: pointer(theme), formatter: (raw: unknown) => {
        const i = (raw as { dataIndex: number }[])[0]!.dataIndex
        if (byShop) return tip(label(i), points.shops.map((s) => ({ value: money(s.values[i]!), label: shopName(s.id), color: shopColor(s.id, theme) })).sort((a, b) => Number(b.value.replace(/\D/g, '')) - Number(a.value.replace(/\D/g, ''))))
        const now = points.total[i]!, was = points.before?.[i]
        return tip(label(i), [{ value: money(now), label: 'this period', color: c.action }, ...(was === undefined ? [] : [{ value: money(was), label: `period before (${signed(now, was)})`, color: c.muted }])])
      } },
      series: byShop
        ? points.shops.map((s) => line(s.id, shopName(s.id), s.values, shopColor(s.id, theme)))
        : [...(points.before ? [line('before', 'Period before', points.before, c.muted, { z: 1 })] : []), line('total', 'This period', points.total, c.action, { areaStyle: { color: c.action, opacity: 0.1 }, z: 3 })],
    }
  }, [points, byShop, label])

  const active = zoom?.view === view && (zoom.a > 0 || zoom.b < points.days.length - 1) ? zoom : null
  const a = active ? points.days[active.a]! : from
  const b = active ? Math.min(to, points.days[active.b]! + step - 1) : to
  const legend = byShop ? points.shops.map((s) => ({ name: shopName(s.id), color: `var(--c-${s.id})` })) : [{ name: 'This period', color: 'var(--c-action)' }, ...(points.before ? [{ name: 'Period before', color: 'var(--c-muted)' }] : [])]
  const best = points.total.indexOf(Math.max(...points.total))
  return (
    <Chart fill className={className} title="Revenue over time" legend={legend} caption={caption(view)} stale={stale} height={360} option={option}
      note={step === 7 ? 'Average per day, week by week' : 'Per day'}
      summary={`Line chart of revenue. ${money(view.revenue.value)} in total. The highest point is ${label(best)} with ${money(points.total[best]!)}.`}
      table={{ head: [step === 7 ? 'Week from' : 'Day', 'Revenue', ...(points.before ? ['Period before'] : []), ...(several ? points.shops.map((s) => shopName(s.id)) : [])], rows: points.days.map((d, i) => [dateShort(toIso(d)), money(points.total[i]!), ...(points.before ? [money(points.before[i]!)] : []), ...(several ? points.shops.map((s) => money(s.values[i]!)) : [])]) }}
      onZoom={(x, y) => { setZoom({ view, a: x, b: y }) }}
      controls={
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
          {several && <Segments label="Show revenue" value={mode} onChange={setMode} options={[{ id: 'total', name: 'Total' }, { id: 'shops', name: 'By shop' }]} />}
          <Key items={legend} />
          {active && <button type="button" className="btn btn-quiet ml-auto" onClick={() => { navigate(path, writeFilter({ ...view.filter, ...(path === '/app/' ? {} : { shops: [], categories: [] }), from: a, to: b })) }}>Use {dateShort(toIso(a))} to {dateShort(toIso(b))} everywhere</button>}
        </div>
      } />
  )
}

const bars = (theme: Look['theme'], names: string[], data: { value: number; color: string }[], narrow: boolean, format: (n: number) => string): EChartsCoreOption => ({
  grid: frame({ right: narrow ? 62 : 74, top: 0 }),
  xAxis: { type: 'value', show: false, min: 0 },
  yAxis: { ...quietAxis(theme), type: 'category', inverse: true, data: names, axisLine: { show: false }, axisLabel: { ...axisText(theme), color: colors[theme].ink, fontSize: 14, width: narrow ? 134 : 150, overflow: 'truncate' } },
  series: [{ id: 'bars', type: 'bar', barMaxWidth: 22, cursor: 'pointer', data: data.map((d) => ({ value: d.value, itemStyle: { color: d.color, borderRadius: [0, 4, 4, 0] } })), label: { ...valueLabel(theme), position: 'right', formatter: (p: { value: number }) => format(p.value) }, emphasis: { itemStyle: { opacity: 0.82 } } }],
})

export function ShopsChart({ view, stale, className }: Props) {
  const rows = useMemo(() => [...view.shops].sort((a, b) => b.revenue - a.revenue), [view])
  const total = view.revenue.value || 1
  const option = useCallback(({ theme, narrow }: Look): EChartsCoreOption => ({
    ...bars(theme, rows.map((s) => shopName(s.id)), rows.map((s) => ({ value: Math.round(s.revenue), color: shopColor(s.id, theme) })), narrow, moneyShort),
    tooltip: { ...tooltip(theme), trigger: 'item', formatter: (p: { dataIndex: number }) => {
      const s = rows[p.dataIndex]!
      return tip(shopName(s.id), [{ value: money(s.revenue), label: `${percent(s.revenue / total)} of the total` }, { value: count(s.orders), label: 'orders' }, ...(s.before === null ? [] : [{ value: signed(s.revenue, s.before), label: 'on the period before' }])], 'Click to open this shop')
    } },
  }), [rows, total])
  const keep = writeFilter({ ...view.filter, shops: [], categories: [] })
  return (
    <Chart className={className} fill title="Sales by shop" note="Choose a bar to open the shop" caption={caption(view)} stale={stale} height={Math.max(170, rows.length * 58)} option={option}
      summary={`Bar chart of revenue by shop. ${rows.map((s) => `${shopName(s.id)} ${money(s.revenue)}`).join(', ')}.`}
      table={{ head: ['Shop', 'Revenue', 'Orders', 'Change'], rows: rows.map((s) => [{ text: shopName(s.id), to: `/app/locations/${s.id}/`, search: keep }, money(s.revenue), count(s.orders), signed(s.revenue, s.before)]) }}
      onPick={({ dataIndex }) => { const s = rows[dataIndex]; if (s) navigate(`/app/locations/${s.id}/`, keep) }} />
  )
}

export function ProductsChart({ view, stale, className }: Props) {
  const rows = view.products.filter((p) => p.revenue > 0)
  const top = useMemo(() => view.products.filter((p) => p.revenue > 0).slice(0, 8), [view])
  const option = useCallback(({ theme, narrow }: Look): EChartsCoreOption => ({
    ...bars(theme, top.map((p) => productName(p.id)), top.map((p) => ({ value: Math.round(p.revenue), color: colors[theme].action })), narrow, moneyShort),
    tooltip: { ...tooltip(theme), trigger: 'item', formatter: (e: { dataIndex: number }) => {
      const p = top[e.dataIndex]!
      return tip(productName(p.id), [{ value: money(p.revenue), label: 'revenue' }, { value: count(p.units), label: 'sold' }, ...(p.before ? [{ value: signed(p.revenue, p.before), label: 'on the period before' }] : [])], 'Click to open this product')
    } },
  }), [top])
  const keep = writeFilter({ ...view.filter, categories: [] })
  return (
    <Chart className={className} fill title="Top products" note={rows.length > 8 ? `By revenue, 8 of ${rows.length}. The table has them all.` : 'By revenue'} caption={caption(view)} stale={stale} height={Math.max(150, top.length * 38)} option={option}
      summary={`Bar chart of the best sellers. ${top.slice(0, 3).map((p) => `${productName(p.id)} ${money(p.revenue)}`).join(', ')}.`}
      table={{ head: ['Product', 'Revenue', 'Sold', 'Change'], rows: rows.map((p) => [{ text: productName(p.id), to: `/app/products/${p.id}/`, search: keep }, money(p.revenue), count(p.units), signed(p.revenue, p.before)]) }}
      onPick={({ dataIndex }) => { const p = top[dataIndex]; if (p) navigate(`/app/products/${p.id}/`, keep) }} />
  )
}

export function HoursChart({ view, stale, className }: Props) {
  const cells = useMemo(() => weekdays.flatMap((_, d) => Array.from({ length: HOURS }, (_, h) => ({ d, h, v: ordersPerHour(view, d, h) }))), [view])
  const top = cells.reduce((a, b) => (b.v > a.v ? b : a))
  const option = useCallback(({ theme, narrow }: Look): EChartsCoreOption => {
    const c = colors[theme]
    const days = { ...quietAxis(theme), type: 'category', data: weekdays.map((d) => d.slice(0, 3)), axisLine: { show: false } }
    const clock = { ...quietAxis(theme), type: 'category', data: Array.from({ length: HOURS }, (_, h) => hour(h + OPEN)), axisLine: { show: false } }
    return {
      // On phones the hours run downwards, which keeps every cell big enough to touch.
      grid: frame({ right: 0, top: narrow ? 26 : 0 }),
      xAxis: narrow ? { ...days, position: 'top' } : clock,
      yAxis: narrow ? { ...clock, inverse: true } : { ...days, inverse: true },
      visualMap: { type: 'continuous', show: false, min: 0, max: Math.max(1, top.v), inRange: { color: ramp(theme) } },
      tooltip: { ...tooltip(theme), trigger: 'item', formatter: (p: { value: [number, number, number] }) => {
        const [x, y, v] = p.value
        const d = narrow ? x : y, h = narrow ? y : x
        return tip(`${weekdays[d]}, ${hours(h + OPEN, h + OPEN + 1)}`, [{ value: decimal(v), label: 'orders in an average hour' }], v ? `${percent(v / top.v)} of the busiest hour` : 'Closed or no sales')
      } },
      series: [{ id: 'heat', type: 'heatmap', data: cells.map(({ d, h, v }) => [narrow ? d : h, narrow ? h : d, Math.round(v * 10) / 10]), itemStyle: { borderColor: c.panel, borderWidth: 2, borderRadius: 4 }, emphasis: { itemStyle: { borderColor: c.ink } } }],
    }
  }, [cells, top.v])
  const [narrow, setNarrow] = useState(false)
  return (
    <div className={`min-w-0 ${className ?? ''}`} ref={useCallback((el: HTMLDivElement | null) => {
      if (!el) return
      const o = new ResizeObserver(() => { setNarrow(el.clientWidth < 560) })
      o.observe(el)
      return () => { o.disconnect() }
    }, [])}>
      <Chart className="h-full" fill title="Busy hours" note={<>Average orders per hour <Scale high={Math.round(top.v)} /></>} caption={caption(view)} stale={stale} height={narrow ? 440 : 300} option={option}
        summary={top.v ? `Heatmap of orders by weekday and hour. The busiest hour is ${weekdays[top.d]} ${hours(top.h + OPEN, top.h + OPEN + 1)} with ${count(top.v)} orders.` : 'No orders in this selection.'}
        table={{ head: ['Hour', ...weekdays.map((d) => d.slice(0, 3))], rows: Array.from({ length: HOURS }, (_, h) => [hour(h + OPEN), ...weekdays.map((_, d) => decimal(ordersPerHour(view, d, h)))]) }} />
    </div>
  )
}
const Scale = ({ high }: { high: number | string }) => (
  <span className="ml-2 inline-flex items-center gap-1.5 whitespace-nowrap"><span>0</span><span aria-hidden="true" className="inline-block h-2.5 w-20 rounded-[3px]" style={{ background: 'linear-gradient(90deg,var(--c-heat0),var(--c-heat1),var(--c-heat2),var(--c-heat3),var(--c-heat4))' }} /><span>{high}</span></span>
)

export function CohortChart({ view, stale, className }: Props) {
  const rows = useMemo(() => view.cohorts.filter((r) => r.kept[0] !== null), [view])
  const option = useCallback(({ theme, narrow }: Look): EChartsCoreOption => {
    const c = colors[theme]
    const data = rows.flatMap((r, y) => r.kept.flatMap((v, x) => (v === null ? [] : [{ value: [x, y, v], label: { color: v > (theme === 'light' ? 0.565 : 0.42) ? (theme === 'light' ? '#FFFFFF' : c['on-action']) : c.ink } }])))
    return {
      grid: frame({ right: 0, top: 24 }),
      xAxis: { ...quietAxis(theme), type: 'category', position: 'top', data: Array.from({ length: 11 }, (_, i) => String(i + 1)), axisLine: { show: false } },
      yAxis: { ...quietAxis(theme), type: 'category', inverse: true, data: rows.map((r) => (narrow ? demoMonth(r.month).replace(/ \d{2}/, ' ') : `${demoMonth(r.month)}  (${count(r.size)})`)), axisLine: { show: false } },
      visualMap: { type: 'continuous', show: false, min: 0.1, max: 0.75, dimension: 2, inRange: { color: ramp(theme) } },
      tooltip: { ...tooltip(theme), trigger: 'item', formatter: (p: { value: [number, number, number] }) => {
        const [x, y, v] = p.value
        const r = rows[y]!
        return tip(`Joined in ${demoMonth(r.month)}`, [{ value: percent(v), label: `came back in ${demoMonth(r.month + x + 1)}` }], `${count(v * r.size)} of ${count(r.size)} members`)
      } },
      series: [{ id: 'cohort', type: 'heatmap', data, label: { show: true, fontFamily: axisText(theme).fontFamily, fontSize: narrow ? 11 : 12, formatter: (p: { value: number[] }) => String(Math.round(p.value[2]! * 100)) }, itemStyle: { borderColor: c.panel, borderWidth: 2, borderRadius: 4 }, emphasis: { itemStyle: { borderColor: c.ink } } }],
    }
  }, [rows])
  if (!rows.length) return (
    <section className={`panel p-4 md:p-5 ${className ?? ''}`}><h2 className="text-xl">Do new members come back?</h2><p className="mt-2 text-soft">Needs at least two complete months of data. Choose a later end date to see it.</p></section>
  )
  return (
    <Chart className={className} title="Do new members come back?" note="% of members who joined in a month and bought again 1, 2, 3… months later" caption={caption(view)} stale={stale} height={Math.max(150, 30 + rows.length * 30)} option={option}
      summary={`Retention table by joining month. ${rows.slice(-3).map((r) => `${demoMonth(r.month)}: ${percent(r.kept[0]!)} came back after one month`).join('. ')}.`}
      table={{ head: ['Joined', 'Members', ...Array.from({ length: 11 }, (_, i) => `+${i + 1}`)], rows: rows.map((r) => [demoMonth(r.month), count(r.size), ...r.kept.map((k) => (k === null ? '' : percent(k)))]) }} />
  )
}

export function DayChart({ view, stale, className }: Props) {
  const option = useCallback(({ theme }: Look): EChartsCoreOption => ({
    grid: frame(),
    xAxis: { ...quietAxis(theme), type: 'category', data: view.hours.map((_, h) => hour(h + OPEN)) },
    yAxis: { ...valueAxis(theme), axisLabel: { ...axisText(theme), formatter: moneyShort } },
    tooltip: { ...tooltip(theme), trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: `${colors[theme].action}14` } }, formatter: (raw: unknown) => { const i = (raw as { dataIndex: number }[])[0]!.dataIndex; return tip(hours(i + OPEN, i + OPEN + 1), [{ value: money(view.hours[i]!), label: 'on an average day' }]) } },
    series: [{ id: 'hours', type: 'bar', barMaxWidth: 24, data: view.hours, itemStyle: { color: colors[theme].action, borderRadius: [4, 4, 0, 0] } }],
  }), [view])
  const best = view.hours.indexOf(Math.max(...view.hours))
  return <Chart className={className} fill title="When it sells" note="Revenue per hour on an average day" caption={caption(view)} stale={stale} height={240} option={option}
    summary={`Column chart by hour. The best hour is ${hours(best + OPEN, best + OPEN + 1)}.`} table={{ head: ['Hour', 'Revenue'], rows: view.hours.map((v, h) => [hour(h + OPEN), money(v)]) }} />
}
