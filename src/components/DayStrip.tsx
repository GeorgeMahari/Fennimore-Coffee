import { HOURS, OPEN } from '../data/calendar'
import { hour, money } from '../lib/format'

/** The signature: one day of sales, one bar per hour, midnight to midnight. */
export function DayStrip({ hours, className = '' }: { hours: number[]; className?: string }) {
  const top = Math.max(...hours, 1)
  const peak = hours.indexOf(Math.max(...hours))
  return (
    <figure className={className}>
      <div className="flex h-16 items-end gap-[3px]" role="img" aria-label={`Average day by hour. The busiest hour starts at ${hour(peak + OPEN)} with ${money(hours[peak] ?? 0)}.`}>
        {Array.from({ length: 24 }, (_, h) => {
          const v = h >= OPEN && h < OPEN + HOURS ? hours[h - OPEN]! : 0
          return (
            <span key={h} title={v ? `${hour(h)}: ${money(v)}` : undefined} className="flex h-full flex-1 items-end">
              <span className={`w-full origin-bottom rounded-t-[2px] transition-transform duration-[400ms] ease-out ${h - OPEN === peak && v ? 'bg-action' : v ? 'bg-muted' : 'bg-line'}`} style={{ height: '100%', transform: `scaleY(${Math.max(0.03, v / top)})` }} />
            </span>
          )
        })}
      </div>
      <figcaption className="num mt-1.5 flex justify-between text-xs text-soft"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></figcaption>
    </figure>
  )
}
