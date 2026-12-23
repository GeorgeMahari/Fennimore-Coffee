import { lazy, type ComponentType } from 'react'
import type { Filter } from '../data/query'

/** The two halves of the site, each in its own file. */
const files = { landing: () => import('./Landing'), dashboard: () => import('./Dashboard') }
type DashboardProps = { path: string; filter: Filter }
const ready: { landing?: ComponentType; dashboard?: ComponentType<DashboardProps> } = {}
const later = { landing: lazy(files.landing), dashboard: lazy(files.dashboard) }

/** Called before React takes over a prerendered page. Otherwise it would swap the finished page for a loading state. */
export async function loadPage(path: string) {
  if (path === '/') ready.landing = (await files.landing()).default
  else if (path.startsWith('/app/')) ready.dashboard = (await files.dashboard()).default
}
export const landingPage = (): ComponentType => ready.landing ?? later.landing
export const dashboardPage = (): ComponentType<DashboardProps> => ready.dashboard ?? later.dashboard
