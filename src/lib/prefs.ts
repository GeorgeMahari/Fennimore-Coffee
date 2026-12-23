import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l) }
const save = (key: string, value: string) => {
  try { localStorage.setItem(key, value) } catch { /* private mode: the choice lasts for this visit */ }
  listeners.forEach((l) => { l() })
}
const root = () => document.documentElement

export const useTheme = () => useSyncExternalStore<Theme>(subscribe, () => (root().dataset.theme === 'dark' ? 'dark' : 'light'), () => 'light')
export function setTheme(theme: Theme, color: string) {
  root().dataset.theme = theme
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', color)
  save('theme', theme)
}

export const useNarrowSidebar = () => useSyncExternalStore(subscribe, () => root().dataset.sidebar === 'narrow', () => false)
export function setNarrowSidebar(narrow: boolean) {
  if (narrow) root().dataset.sidebar = 'narrow'
  else delete root().dataset.sidebar
  save('sidebar', narrow ? 'narrow' : 'wide')
}

const calm = '(prefers-reduced-motion: reduce)'
export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia(calm).matches
