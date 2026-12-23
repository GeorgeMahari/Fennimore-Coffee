import { useSyncExternalStore } from 'react'

/** A very small history router. Every path is also a real HTML file after the build, so links work on static hosting. */
const base = import.meta.env.BASE_URL
export interface Place { path: string; search: string }

let server: Place = { path: '/', search: '' }
export const setServerPlace = (path: string) => { server = { path, search: '' } }

const read = (): Place => {
  const inside = '/' + location.pathname.slice(base.length)
  return { path: inside.endsWith('/') ? inside : `${inside}/`, search: location.search }
}
let current: Place | null = null
const listeners = new Set<() => void>()
const now = () => (current ??= read())
const changed = () => { current = read(); listeners.forEach((l) => { l() }) }
if (typeof window !== 'undefined') {
  server = { path: read().path, search: '' }
  addEventListener('popstate', changed)
}

export const href = (path: string, search = '') => base + path.replace(/^\//, '') + search

export function navigate(path: string, search = '', replace = false) {
  const samePage = path === now().path
  history[replace ? 'replaceState' : 'pushState'](null, '', href(path, search))
  changed()
  if (!samePage) {
    scrollTo({ top: 0, behavior: 'instant' })
    // Screen readers and keyboards continue from the new page's title.
    requestAnimationFrame(() => document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }))
  }
}

export const usePlace = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, now, () => server)
