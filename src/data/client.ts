import { useEffect, useRef, useState } from 'react'
import type { LandingFigures } from './landing.ts'
import type { Filter, View } from './query.ts'
import type { Request } from './answer.ts'

/** Results by question. The build fills in the answer for each page's default view. */
const known = new Map<string, unknown>()
export const remember = (key: string, value: unknown) => { known.set(key, value) }
export const keyOf = (r: Request) => JSON.stringify(r)

let worker: Worker | null | undefined
let next = 0
const open = new Map<number, { request: Request; resolve: (value: unknown) => void }>()

const answerHere = async (request: Request) => (await import('./answer.ts')).answer(request)

/** Without a working worker the figures are computed on the page itself: slower, but correct. */
function giveUpOnWorker() {
  worker?.terminate()
  worker = null
  open.forEach(({ request, resolve }) => { void answerHere(request).then(resolve) })
  open.clear()
}
function start() {
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<{ id: number; result: unknown }>) => { open.get(data.id)?.resolve(data.result); open.delete(data.id) }
    worker.onerror = giveUpOnWorker
  } catch { worker = null }
}

function ask<T>(request: Request): Promise<T> {
  if (worker === undefined) start()
  if (!worker) return answerHere(request) as Promise<T>
  const id = next++
  return new Promise((resolve) => {
    open.set(id, { request, resolve: resolve as (value: unknown) => void })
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
  return { value: value ?? last.current, stale: !value }
}

export const useView = (filter: Filter) => useAnswer<View>({ type: 'view', filter })
export const useLanding = () => useAnswer<LandingFigures>({ type: 'landing' }).value
export const fetchRows = (filter: Filter) => ask<(string | number)[][]>({ type: 'rows', filter })
/** Gets the worker ready, so the first filter change is instant. */
export const warmUp = () => { void ask({ type: 'landing' }).then((r) => { remember(keyOf({ type: 'landing' }), r) }) }
