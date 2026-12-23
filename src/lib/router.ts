import { useEffect, useRef, useSyncExternalStore } from 'react'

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
  // The same object when there is no query, so taking over the page does not count as a change.
  current = read()
  server = current.search ? { path: current.path, search: '' } : current
  addEventListener('popstate', changed)
}

export const currentPath = () => now().path

export const href = (path: string, search = '') => base + path.replace(/^\//, '') + search

/** Set after moving to another page, until its title has taken the focus. */
let arrived = false

export function navigate(path: string, search = '', replace = false) {
  const samePage = path === now().path
  if (!samePage) arrived = true
  history[replace ? 'replaceState' : 'pushState'](null, '', href(path, search))
  changed()
  if (!samePage) {
    scrollTo({ top: 0, behavior: 'instant' })
  }
}

/** For a page's title: screen readers and keyboards continue from it, however long the page took to load. */
export function useTitle() {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!arrived) return
    arrived = false
    title.current?.focus({ preventScroll: true })
  }, [])
  return title
}

export const usePlace = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, now, () => server)
