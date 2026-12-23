import type { EChartsCoreOption } from 'echarts/core'
import { useCallback, useMemo } from 'react'
import { Chart, type Look } from '../charts/Chart'
import { axisText, frame, pointer, quietAxis, tip, tooltip, valueAxis, valueLabel } from '../charts/style'
import { colors } from '../content'
import { count, countShort, date, dateShort, decimal, monthName, percent } from '../lib/format'
import type { Report } from './analyse'

export const amount = (r: Report, n: number) => `${n < 0 ? '-' : ''}${r.currency ?? ''}${Math.abs(n) >= 100 ? count(Math.abs(n)) : r.currency ? Math.abs(n).toFixed(2) : decimal(Math.abs(n))}`
const short = (r: Report, n: number) => `${n < 0 ? '-' : ''}${r.currency ?? ''}${countShort(Math.abs(n))}`
const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const captionOf = (r: Report) => `${date(r.from)} to ${date(r.to)}. ${count(r.used)} rows.`

export function SeriesChart({ report: r }: { report: Report }) {
  const label = useCallback((iso: string) => (r.step === 'month' ? monthName(iso) : r.step === 'week' ? `Week of ${date(iso)}` : date(iso)), [r])
  const option = useCallback(({ theme }: Look): EChartsCoreOption => {
    const c = colors[theme]
    return {
      grid: frame({ bottom: 58 }),
      xAxis: { ...quietAxis(theme), type: 'category', boundaryGap: false, data: r.series.map((s) => (r.step === 'month' ? monthName(s.start) : dateShort(s.start))), axisLabel: { ...axisText(theme), hideOverlap: true, alignMinLabel: 'left', alignMaxLabel: 'right' } },
      yAxis: { ...valueAxis(theme), axisLabel: { ...axisText(theme), formatter: (n: number) => short(r, n) } },
      dataZoom: [{ type: 'slider', height: 28, bottom: 4, left: 8, right: 14, borderColor: 'transparent', backgroundColor: c.sunk, fillerColor: `${c.action}26`, dataBackground: { lineStyle: { color: c.muted }, areaStyle: { color: c.line, opacity: 1 } }, selectedDataBackground: { lineStyle: { color: c.action }, areaStyle: { color: c.action, opacity: 0.15 } }, handleStyle: { color: c.panel, borderColor: c.edge }, moveHandleSize: 0, showDetail: false }],
      tooltip: { ...tooltip(theme), trigger: 'axis', axisPointer: pointer(theme), formatter: (raw: unknown) => { const s = r.series[(raw as { dataIndex: number }[])[0]!.dataIndex]!; return tip(label(s.start), [{ value: amount(r, s.perDay), label: r.step === 'day' ? r.name.value : 'per day on average', color: c.action }]) } },
      series: [{ id: 'series', type: 'line', data: r.series.map((s) => s.perDay), showSymbol: r.series.length < 3, symbolSize: 8, lineStyle: { width: 2, color: c.action }, itemStyle: { color: c.action }, areaStyle: { color: c.action, opacity: 0.1 } }],
    }
  }, [r, label])
  return <Chart fill className="h-full" title={`${r.name.value} over time`} note={r.step === 'day' ? 'Per day' : `Average per day, ${r.step} by ${r.step}`} caption={captionOf(r)} height={340} option={option}
    summary={`Line chart, ${amount(r, r.total)} in total between ${date(r.from)} and ${date(r.to)}.`} table={{ head: [`${r.step === 'day' ? 'Day' : r.step === 'week' ? 'Week of' : 'Month'}`, r.name.value], rows: r.series.map((s) => [r.step === 'month' ? monthName(s.start) : date(s.start), amount(r, s.perDay)]) }} />
}

export function GroupsChart({ report: r }: { report: Report }) {
  const top = useMemo(() => {
    if (r.groups.length <= 10) return r.groups
    const rest = r.groups.slice(9)
    return [...r.groups.slice(0, 9), { name: `Other (${rest.length})`, total: rest.reduce((s, g) => s + g.total, 0), count: rest.reduce((s, g) => s + g.count, 0) }]
  }, [r])
  const option = useCallback(({ theme, narrow }: Look): EChartsCoreOption => ({
    grid: frame({ right: 72, top: 0 }),
    xAxis: { type: 'value', show: false },
    yAxis: { ...quietAxis(theme), type: 'category', inverse: true, data: top.map((g) => g.name), axisLine: { show: false }, axisLabel: { ...axisText(theme), color: colors[theme].ink, fontSize: 14, width: narrow ? 110 : 160, overflow: 'truncate' } },
    tooltip: { ...tooltip(theme), trigger: 'item', formatter: (p: { dataIndex: number }) => { const g = top[p.dataIndex]!; return tip(g.name, [{ value: amount(r, g.total), label: r.total ? `${percent(g.total / r.total)} of the total` : '' }, { value: count(g.count), label: 'rows' }]) } },
    series: [{ id: 'groups', type: 'bar', barMaxWidth: 22, data: top.map((g) => g.total), itemStyle: { color: colors[theme].action, borderRadius: [0, 4, 4, 0] }, label: { ...valueLabel(theme), position: 'right', formatter: (p: { value: number }) => short(r, p.value) } }],
  }), [r, top])
  return <Chart fill className="h-full" title={`By ${(r.name.category ?? '').toLowerCase()}`} note={r.groups.length > 10 ? 'The nine largest and the rest together' : 'Largest first'} caption={captionOf(r)} height={Math.max(160, top.length * 40)} option={option}
    summary={`Bar chart. ${top.slice(0, 3).map((g) => `${g.name} ${amount(r, g.total)}`).join(', ')}.`} table={{ head: [r.name.category ?? 'Group', r.name.value, 'Rows'], rows: r.groups.slice(0, 200).map((g) => [g.name, amount(r, g.total), count(g.count)]) }} />
}

export function WeekdayChart({ report: r }: { report: Report }) {
  const option = useCallback(({ theme }: Look): EChartsCoreOption => ({
    grid: frame({ top: 24 }),
    xAxis: { ...quietAxis(theme), type: 'category', data: dayNames.map((d) => d.slice(0, 3)) },
    yAxis: { ...valueAxis(theme), axisLabel: { ...axisText(theme), formatter: (n: number) => short(r, n) } },
    tooltip: { ...tooltip(theme), trigger: 'item', formatter: (p: { dataIndex: number }) => tip(dayNames[p.dataIndex]!, [{ value: amount(r, r.weekdays[p.dataIndex]!), label: 'on an average day' }]) },
    series: [{ id: 'days', type: 'bar', barMaxWidth: 24, data: r.weekdays, itemStyle: { color: colors[theme].action, borderRadius: [4, 4, 0, 0] } }],
  }), [r])
  return <Chart fill className="h-full" title="By weekday" note="Average per day" caption={captionOf(r)} height={Math.max(220, Math.min(10, r.groups.length) * 40)} option={option}
    summary={`Column chart. ${dayNames.map((d, i) => `${d} ${amount(r, r.weekdays[i]!)}`).join(', ')}.`} table={{ head: ['Weekday', r.name.value], rows: dayNames.map((d, i) => [d, amount(r, r.weekdays[i]!)]) }} />
}
