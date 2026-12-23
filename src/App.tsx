import { LazyMotion, MotionConfig } from 'motion/react'
import { lazy, Suspense, useEffect, useMemo } from 'react'
import { Loading } from './components/Empty'
import { Toasts } from './components/Toasts'
import { readFilter } from './lib/filters'
import { usePlace } from './lib/router'
import { NotFound } from './pages/NotFound'
import { pages } from './routes'

const Landing = lazy(() => import('./pages/Landing'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const features = () => import('./motion-features').then((m) => m.default)

export function App() {
  const { path, search } = usePlace()
  const filter = useMemo(() => readFilter(search), [search])
  useEffect(() => { document.title = pages.find((p) => p.path === path)?.title ?? 'Page not found' }, [path])
  return (
    <LazyMotion strict features={features}>
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<div className="mx-auto max-w-5xl p-6"><Loading /></div>}>
          {path === '/' ? <Landing /> : path.startsWith('/app/') ? <Dashboard path={path} filter={filter} /> : <main id="main"><NotFound /></main>}
        </Suspense>
        <Toasts />
      </MotionConfig>
    </LazyMotion>
  )
}
