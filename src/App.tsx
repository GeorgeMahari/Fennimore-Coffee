import { LazyMotion, MotionConfig } from 'motion/react'
import { createElement, Suspense, useEffect, useMemo } from 'react'
import { Loading } from './components/Empty'
import { Safety } from './components/Safety'
import { Toasts } from './components/Toasts'
import { readFilter } from './lib/filters'
import { usePlace } from './lib/router'
import { dashboardPage, landingPage } from './pages/load'
import { NotFound } from './pages/NotFound'
import { pages } from './routes'

const features = () => import('./motion-features').then((m) => m.default)

export function App() {
  const { path, search } = usePlace()
  const filter = useMemo(() => readFilter(search), [search])
  useEffect(() => { document.title = pages.find((p) => p.path === path)?.title ?? 'Page not found' }, [path])
  return (
    <LazyMotion strict features={features}>
      <MotionConfig reducedMotion="user">
        <Safety>
        <Suspense fallback={<div className="mx-auto max-w-5xl p-6"><Loading /></div>}>
          {path === '/' ? createElement(landingPage()) : path.startsWith('/app/') ? createElement(dashboardPage(), { path, filter }) : <main id="main"><NotFound /></main>}
        </Suspense>
        </Safety>
        <Toasts />
      </MotionConfig>
    </LazyMotion>
  )
}
