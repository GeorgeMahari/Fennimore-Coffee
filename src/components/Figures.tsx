import type { Measure, View } from '../data/query'
import { cents, changeSize, count, money, percent } from '../lib/format'
import { Count } from './Count'
import { Icon } from './Icon'

function Trend({ points }: { points: number[] }) {
  if (points.length < 3) return <div className="h-8" />
  const min = Math.min(...points), span = Math.max(...points) - min || 1
  const xy = points.map((p, i) => [(i / (points.length - 1)) * 116 + 2, 28 - ((p - min) / span) * 24] as const)
  const [x, y] = xy.at(-1)!
  return (
    <svg viewBox="0 0 124 32" className="h-8 w-full max-w-36 overflow-visible" aria-hidden="true" preserveAspectRatio="xMinYMid meet">
      <polyline points={xy.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--c-muted)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x} cy={y} r="4" fill="var(--c-action)" stroke="var(--c-panel)" strokeWidth="2" />
    </svg>
  )
}

export function Change({ measure, days, points }: { measure: Pick<Measure, 'value' | 'previous'>; days: number; points?: boolean }) {
  const before = days === 1 ? 'the day before' : `previous ${days} days`
  if (measure.previous === null) return <p className="text-sm text-soft">No earlier data to compare</p>
  const move = points ? measure.value - measure.previous : measure.previous ? measure.value / measure.previous - 1 : 0
  const flat = Math.abs(move) < (points ? 0.005 : 0.0005)
  const amount = points ? `${(Math.abs(move) * 100).toFixed(1)} pts` : changeSize(move)
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-soft">
      <span className={`inline-flex items-center gap-0.5 font-semibold whitespace-nowrap ${flat ? 'text-soft' : move > 0 ? 'text-good' : 'text-bad'}`}><Icon name={flat ? 'flat' : move > 0 ? 'up' : 'fall'} size={15} />{flat ? 'About the same' : `${move > 0 ? 'Up' : 'Down'} ${amount}`}</span>
      <span>{flat ? 'as' : 'on'} {before}</span>
    </p>
  )
}

const perOrder = (n: number) => cents(n)

export function Figures({ view, stale, product }: { view: View; stale: boolean; product?: boolean }) {
  const days = view.filter.to - view.filter.from + 1
  const cells = [
    { label: 'Revenue', measure: view.revenue, format: money },
    { label: product ? 'Units sold' : 'Orders', measure: product ? view.units : view.orders, format: count },
    { label: product || view.filter.categories.length ? 'Spend per order on this' : 'Average ticket', measure: view.ticket, format: perOrder },
    { label: 'Returning members', measure: view.returning, format: percent, points: true, note: 'Loyalty members who came at least twice in this period, out of all who came.' },
  ]
  return (
    <section aria-label="Key figures" className="panel grid grid-cols-2 xl:grid-cols-[1.35fr_1fr_1fr_1fr]" data-live data-stale={stale}>
      {cells.map(({ label, measure, format, points, note }, i) => (
        <div key={label} title={note} className={`flex flex-col gap-1 border-line p-3.5 md:p-5 ${i % 2 ? 'border-l' : ''} ${i > 1 ? 'border-t xl:border-t-0' : ''} ${i === 2 ? 'xl:border-l' : ''}`}>
          <h2 className="font-sans text-sm leading-snug md:text-[.9375rem] font-medium text-soft">{label}</h2>
          <p className={`font-display leading-none font-bold tracking-tight ${i ? 'text-[1.75rem] max-[350px]:text-2xl md:text-4xl' : 'text-[1.75rem] max-[350px]:text-2xl md:text-5xl'}`}><Count value={measure.value} format={format} /></p>
          <div className="mt-auto pt-2"><Trend points={measure.trend} /></div>
          <Change measure={measure} days={days} points={points} />
        </div>
      ))}
    </section>
  )
}
