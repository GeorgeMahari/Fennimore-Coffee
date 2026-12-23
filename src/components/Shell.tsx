import { useState, type ReactNode } from 'react'
import { app, brand, colors } from '../content'
import type { Filter } from '../data/query'
import { writeFilter } from '../lib/filters'
import { setNarrowSidebar, setTheme, useNarrowSidebar, useTheme } from '../lib/prefs'
import { usePlace } from '../lib/router'
import { toast } from '../lib/toast'
import { Icon, type IconName } from './Icon'
import { Link } from './Link'
import { Logo } from './Logo'

const items: { to: string; name: string; icon: IconName }[] = [
  { to: '/app/', name: app.nav.overview, icon: 'overview' },
  { to: '/app/locations/', name: app.nav.locations, icon: 'shop' },
  { to: '/app/products/', name: app.nav.products, icon: 'cup' },
  { to: '/app/your-data/', name: app.nav.upload, icon: 'file' },
]

export function ThemeButton() {
  const theme = useTheme()
  const other = theme === 'dark' ? 'light' : 'dark'
  return <button type="button" className="btn-icon" title={`Use ${other} theme`} aria-label={`Use ${other} theme`} onClick={() => { setTheme(other, colors[other].ground) }}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
}

export function Shell({ filter, children }: { filter: Filter; children: ReactNode }) {
  const { path } = usePlace()
  const narrow = useNarrowSidebar()
  // The period is worth keeping between pages. Shops and categories belong to the page they were set on.
  const keep = writeFilter({ ...filter, shops: [], categories: [] })
  const on = (to: string) => (to === '/app/' ? path === to : path.startsWith(to))
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[232px_minmax(0,1fr)] lg:narrow:grid-cols-[76px_minmax(0,1fr)]">
      <a href="#main" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-panel p-4 lg:flex">
        <Link to="/" aria-label={`${brand.name}, about this demo`} className="flex min-h-11 items-center rounded-control px-2"><Logo word={!narrow} /></Link>
        <nav aria-label="Main" className="mt-6">
          <ul className="grid gap-1">
            {items.map((i) => (
              <li key={i.to}>
                <Link to={i.to} search={keep} aria-current={on(i.to) ? 'page' : undefined} title={narrow ? i.name : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-control px-3 transition-colors duration-150 ${on(i.to) ? 'bg-wash font-semibold' : 'text-soft hover:bg-wash hover:text-ink'}`}>
                  <Icon name={i.icon} /><span className="narrow:sr-only">{i.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto grid gap-3">
          <p className="rounded-control bg-sunk px-3 py-2.5 text-sm text-soft narrow:hidden"><strong className="font-semibold text-ink">{app.demoLabel}.</strong> {brand.business} is fictional and its figures are generated.</p>
          <button type="button" className="btn-icon" aria-pressed={narrow} title={narrow ? 'Widen sidebar' : 'Collapse sidebar'} aria-label="Collapse sidebar" onClick={() => { setNarrowSidebar(!narrow) }}><Icon name="panel" /></button>
        </div>
      </aside>
      <header className="flex items-center justify-between border-b border-line bg-panel py-1.5 pr-2 pl-4 lg:hidden">
        <Link to="/" aria-label={`${brand.name}, about this demo`} className="flex min-h-11 items-center"><Logo /></Link>
        <div className="flex items-center"><span className="rounded-full bg-sunk px-2.5 py-0.5 text-sm text-soft">{app.demoLabel}</span><ThemeButton /></div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1520px] min-w-0 px-4 pt-5 pb-28 md:px-6 lg:px-8 lg:pt-6 lg:pb-12">{children}</main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-4">
          {items.map((i) => (
            <li key={i.to}><Link to={i.to} search={keep} aria-current={on(i.to) ? 'page' : undefined} className={`grid min-h-16 place-content-center justify-items-center gap-0.5 text-[.8125rem] ${on(i.to) ? 'font-semibold text-action' : 'text-soft'}`}><Icon name={i.icon} size={22} />{i.name}</Link></li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

/** Copies the address, which holds every filter. */
export function ShareButton() {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      setDone(true)
      setTimeout(() => { setDone(false) }, 1800)
      toast('Link copied. It opens this exact view.')
    } catch { toast('Copying is blocked here. The address bar has the same link.', 'bad') }
  }
  return <button type="button" className="btn btn-quiet bg-panel max-md:w-11 max-md:px-0" onClick={() => { void copy() }}><Icon name={done ? 'check' : 'link'} size={18} /><span className="max-md:sr-only">Copy link</span></button>
}
