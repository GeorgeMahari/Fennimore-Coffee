import { useEffect, useRef, useState } from 'react'
import type { LandingFigures } from './landing.ts'
import type { Filter, View } from './query.ts'
import type { Request } from './worker.ts'

/** Results by question. The build fills in the answer for each page's default view. */
const known = new Map<string, unknown>()
export const remember = (key: string, value: unknown) => { known.set(key, value) }
export const keyOf = (r: Request) => JSON.stringify(r)

let worker: Worker | undefined
let next = 0
const open = new Map<number, (value: unknown) => void>()

function ask<T>(request: Request): Promise<T> {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<{ id: number; result: unknown }>) => { open.get(data.id)?.(data.result); open.delete(data.id) }
  }
  const id = next++
  return new Promise((resolve) => {
    open.set(id, resolve as (value: unknown) => void)
    worker?.postMessage({ id, request })
  })
}

/** Shows the last answer, marked stale, until the new one is ready. */
function useAnswer<T>(request: Request): { value: T | undefined; stale: boolean } {
  const key = keyOf(request)
  const [, refresh] = useState(0)
  const last = useRef<T | undefined>(undefined)
  const value = known.get(key) as T | undefined
  useEffect(() => {
    if (value) { last.current = value; return }
    let live = true
    void ask<T>(JSON.parse(key) as Request).then((result) => {
      if (known.size > 60) known.delete(known.keys().next().value as string)
      known.set(key, result)
      if (live) refresh((n) => n + 1)
    })
    return () => { live = false }
  }, [key, value])
  // eslint-disable-next-line react-hooks/refs -- deliberately shows the previous answer while waiting
  return { value: value ?? last.current, stale: !value }
}

export const useView = (filter: Filter) => useAnswer<View>({ type: 'view', filter })
export const useLanding = () => useAnswer<LandingFigures>({ type: 'landing' }).value
export const fetchRows = (filter: Filter) => ask<(string | number)[][]>({ type: 'rows', filter })
/** Gets the worker ready, so the first filter change is instant. */
export const warmUp = () => { void ask({ type: 'landing' }).then((r) => { remember(keyOf({ type: 'landing' }), r) }) }
