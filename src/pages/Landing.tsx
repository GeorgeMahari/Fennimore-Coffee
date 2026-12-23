import { m, useMotionValueEvent, useScroll } from 'motion/react'
import { useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { Link } from '../components/Link'
import { Logo } from '../components/Logo'
import { ThemeButton } from '../components/Shell'
import { brand, contact, landing } from '../content'
import { HOURS, OPEN } from '../data/calendar'
import { useLanding } from '../data/client'
import { count, hour, money } from '../lib/format'
import { useTitle } from '../lib/router'
import { Skyline } from '../landing/Skyline'

const base = import.meta.env.BASE_URL
const FIRST = 7, END = 20

/** One Saturday, driven by scrolling. Without scripts or motion the finished day is shown. */
function Day() {
  const stage = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start start', 'end end'] })
  const [clock, setClock] = useState(END)
  useMotionValueEvent(scrollYProgress, 'change', (p) => { setClock(Math.round(FIRST + Math.min(1, p * 1.08) * (END - FIRST))) })
  const saturday = useLanding()?.saturday
  const orders = saturday?.orders ?? new Array<number>(HOURS).fill(0)
  const top = Math.max(...orders, 1)
  const total = orders.reduce((a, b) => a + b, 0) || 1
  const so = orders.reduce((sum, n, h) => sum + (h + OPEN < clock ? n : 0), 0)
  const moment = landing.day.moments.findLast((x) => x.hour <= clock) ?? landing.day.moments[0]!
  return (
    <section ref={stage} aria-labelledby="day" className="relative border-y border-line bg-panel motion-safe:h-[260vh]">
      <div className="mx-auto grid max-w-[1360px] content-center gap-8 px-4 py-16 md:px-8 motion-safe:sticky motion-safe:top-0 motion-safe:h-dvh">
        <div className="max-w-[60ch]"><h2 id="day" className="text-4xl font-bold tracking-tight md:text-5xl">{landing.day.title}</h2><p className="mt-3 text-lg text-soft">{landing.day.intro}</p></div>
        <div>
          <div className="flex h-[34vh] max-h-80 min-h-40 items-end gap-1 md:gap-2" role="img" aria-label={`Orders per hour on an average Saturday. The peak is ${count(top)} orders at ${hour(orders.indexOf(top) + OPEN)}.`}>
            {Array.from({ length: 24 }, (_, h) => {
              const n = orders[h - OPEN] ?? 0
              const past = h < clock
              return <span key={h} className="flex h-full flex-1 items-end"><span className={`h-full w-full origin-bottom rounded-t-[3px] transition duration-300 ease-out ${past && n ? (n === top ? 'bg-action' : 'bg-[color-mix(in_oklab,var(--c-action)_45%,var(--c-panel))]') : 'bg-line'}`} style={{ transform: `scaleY(${past && n ? Math.max(0.03, n / top) : 0.03})` }} /></span>
            })}
          </div>
          <div aria-hidden="true" className="num mt-2 flex justify-between text-sm text-soft"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div>
        </div>
        <div className="grid gap-x-10 gap-y-2 md:grid-cols-[auto_1fr] md:items-baseline">
          <p className="font-display text-4xl font-bold tracking-tight md:min-w-[22rem]"><span className="inline-block min-w-[4.6ch]">{hour(clock)}</span><span className="text-2xl font-semibold text-soft">{money(((saturday?.revenue ?? 0) * so) / total)} taken</span></p>
          <p className="min-h-14 text-xl md:min-h-8">{moment.text}</p>
        </div>
      </div>
    </section>
  )
}

function Messy() {
  const { title, intro, action, privacy, lines } = landing.messy
  return (
    <section aria-labelledby="messy" className="mx-auto grid max-w-[1360px] gap-10 px-4 py-20 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:items-center lg:gap-16 lg:py-28">
      <div><h2 id="messy" className="text-4xl font-bold tracking-tight md:text-5xl">{title}</h2><p className="mt-4 text-lg text-soft">{intro}</p>
        <Link to="/app/your-data/" className="btn btn-quiet mt-6 bg-panel">{action}<Icon name="arrow" size={18} /></Link>
        <p className="mt-4 flex items-center gap-2 text-[.9375rem] font-medium"><Icon name="lock" size={17} className="text-action" />{privacy}</p></div>
      <ul className="panel divide-y divide-line">
        <li aria-hidden="true" className="hidden grid-cols-2 gap-6 px-5 py-3 text-sm font-semibold text-soft sm:grid"><span>In the file</span><span>What PULSE reads</span></li>
        {lines.map((l, i) => (
          <li key={l.raw} className="grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-2 sm:items-center">
            <span className="text-soft"><span className="sr-only">In the file: </span>{l.raw}</span>
            <m.span initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.8 }} transition={{ duration: 0.4, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }} className="num font-semibold">
              {l.read ? <span className="grid grid-cols-[1.15fr_1.2fr_.8fr] gap-2"><span>{l.read[0]}</span><span>{l.read[1]}</span><span className="text-right">{l.read[2]}</span></span> : <span className="flex items-center gap-2 text-bad"><Icon name="alert" size={17} />Skipped: {l.skipped?.toLowerCase()}</span>}
            </m.span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Landing() {
  const title = useTitle()
  return (
    <>
      <a href="#main" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
      <header className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3 md:px-8">
        <Link to="/" aria-label={`${brand.name} home`} className="flex min-h-11 items-center"><Logo /></Link>
        <div className="flex items-center gap-2"><ThemeButton /><a href={contact.href} className="btn btn-quiet max-sm:hidden">{contact.label}</a></div>
      </header>
      <main id="main">
        <section aria-labelledby="hero" className="mx-auto grid max-w-[1360px] items-center gap-x-6 gap-y-6 pb-16 md:px-4 lg:min-h-[min(46rem,calc(100dvh-5.5rem))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:px-8 lg:pt-6 lg:pb-14">
          <div className="px-4 pt-8 lg:px-0 lg:pt-0">
            <h1 ref={title} id="hero" tabIndex={-1} className="text-[2.625rem] leading-[1.02] font-bold tracking-tight outline-none sm:text-6xl xl:text-[4.25rem]">{landing.headline}</h1>
            <p className="mt-5 max-w-[52ch] text-lg text-soft">{landing.intro}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3"><Link to="/app/" className="btn btn-main min-h-13 px-6 text-lg">{landing.open}<Icon name="arrow" /></Link><Link to="/app/your-data/" className="link inline-flex min-h-11 items-center">{landing.own}</Link></div>
          </div>
          <Skyline />
        </section>
        <Day />
        <Messy />
        <section aria-labelledby="close" className="overflow-hidden border-t border-line bg-panel">
          <div className="mx-auto max-w-[1360px] px-4 pt-20 md:px-8 lg:pt-28">
            <div className="grid gap-x-16 gap-y-5 lg:grid-cols-2 lg:items-end"><h2 id="close" className="text-4xl font-bold tracking-tight md:text-5xl">{landing.close.title}</h2><div><p className="text-lg text-soft">{landing.close.intro}</p><Link to="/app/" className="btn btn-main mt-5 min-h-13 px-6 text-lg">{landing.open}<Icon name="arrow" /></Link></div></div>
            <Link to="/app/" aria-label={landing.open} className="group mt-12 block h-72 overflow-hidden rounded-t-panel border border-b-0 border-line md:h-[30rem]">
              {(['light', 'dark'] as const).map((t) => <img key={t} src={`${base}media/overview-${t}.webp`} alt={landing.close.previewAlt} width={1440} height={1000} loading="lazy" className={`w-full min-w-[720px] transition-transform duration-[400ms] ease-out group-hover:-translate-y-2 ${t === 'dark' ? 'hidden dark:block' : 'dark:hidden'}`} />)}
            </Link>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-8 text-[.9375rem] text-soft md:px-8"><p className="max-w-[60ch]">{landing.footer}</p><a href={contact.href} className="link inline-flex min-h-11 items-center">{contact.label}</a></footer>
    </>
  )
}
