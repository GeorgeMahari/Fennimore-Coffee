import { AnimatePresence, m } from 'motion/react'
import { LAST } from '../data/calendar'
import { findInsights, type Insight } from '../data/insights'
import type { View } from '../data/query'
import { readFilter, writeFilter } from '../lib/filters'
import { usePlace } from '../lib/router'
import { Icon, type IconName } from './Icon'
import { Link } from './Link'

const tones: Record<Insight['tone'], { word: string; icon: IconName; className: string }> = {
  act: { word: 'Do this', icon: 'act', className: 'bg-action text-on-action' },
  watch: { word: 'Watch', icon: 'eye', className: 'border border-edge text-ink' },
  good: { word: 'Working', icon: 'up', className: 'bg-wash text-good' },
}

export function Insights({ view, stale, limit = 4, wide }: { view: View; stale: boolean; limit?: number; wide?: boolean }) {
  const { path, search } = usePlace()
  const found = findInsights(view, limit)
  const current = readFilter(search)
  return (
    <section aria-labelledby="insights" className="panel flex flex-col p-4 md:p-5">
      <h2 id="insights" className="text-xl">Worth knowing</h2>
      <p className="text-sm text-soft">Found by rules in the figures on this page</p>
      <ul data-live data-stale={stale} className={`mt-1 ${wide ? 'grid gap-x-8 md:grid-cols-2' : ''}`}>
        <AnimatePresence initial={false} mode="popLayout">
          {found.map((i) => {
            const tone = tones[i.tone]
            const here = i.link?.to === path && !i.link.filter
            return (
              <m.li key={i.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.24 }} className="border-b border-line py-4 last:border-0">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[.8125rem] font-semibold ${tone.className}`}><Icon name={tone.icon} size={14} />{tone.word}</span>
                <h3 className="mt-2 text-[1.0625rem] leading-snug">{i.title}</h3>
                <p className="mt-1 text-[.9375rem] text-soft">{i.detail}</p>
                <p className="mt-2 text-sm font-medium">{i.evidence}</p>
                {i.link && !here && <Link to={i.link.to} search={writeFilter({ ...current, ...(i.link.to === '/app/' ? {} : { shops: [], categories: [] }), ...i.link.filter })} className="link mt-1 inline-flex min-h-8 items-center gap-1 text-[.9375rem]">{i.link.label}<Icon name="arrow" size={15} /></Link>}
              </m.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {!found.length && <p className="py-6 text-soft">Nothing stands out in this selection. {view.filter.to - view.filter.from < 27 && view.filter.to <= LAST ? 'A longer period usually shows more.' : 'That can be good news.'}</p>}
    </section>
  )
}
