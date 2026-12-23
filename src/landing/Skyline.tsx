import { useEffect, useRef, useState } from 'react'
import { landing, shops } from '../content'
import { useLanding } from '../data/client'
import { rowsBySize } from './rows'
import { reducedMotion } from '../lib/prefs'

const base = import.meta.env.BASE_URL
const srcSet = (type: string) => [480, 800, 1200, 1600].map((w) => `${base}media/skyline-${w}.${type} ${w}w`).join(', ')

/** Weak devices, data saving and reduced motion keep the still picture. */
function capable() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (reducedMotion() || nav.connection?.saveData || navigator.hardwareConcurrency < 4 || (nav.deviceMemory ?? 8) < 4) return false
  return !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
}

export function Skyline() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState(false)
  const figures = useLanding()
  const values = figures?.skyline
  useEffect(() => {
    if (!values) return
    let stop: (() => void) | undefined, gone = false, timer = 0
    const start = () => {
      if (gone || !canvas.current || !capable()) return
      import('./live').then(({ startSkyline }) => { if (!gone && canvas.current) stop = startSkyline(canvas.current, ...rowsBySize(values), () => { setLive(true) }, () => { setLive(false) }) }, () => { /* the still stays */ })
    }
    // Phones wait for the first touch or scroll, so the page itself comes first.
    const touch = matchMedia('(pointer: coarse)').matches
    const once = { once: true, passive: true }
    if (touch) { addEventListener('pointerdown', start, once); addEventListener('scroll', start, once) } else timer = window.setTimeout(start, 700)
    return () => { gone = true; clearTimeout(timer); removeEventListener('pointerdown', start); removeEventListener('scroll', start); stop?.() }
  }, [values])
  return (
    <figure>
      <div className="relative aspect-3/2 w-full">
        <picture>
          <source type="image/avif" srcSet={srcSet('avif')} sizes="(min-width: 1024px) 58vw, 100vw" />
          <img src={`${base}media/skyline-800.webp`} srcSet={srcSet('webp')} sizes="(min-width: 1024px) 58vw, 100vw" width={1200} height={800} fetchPriority="high" alt={landing.skylineAlt} className={`size-full transition-opacity delay-200 duration-300 ${live ? 'opacity-0' : ''}`} />
        </picture>
        <canvas ref={canvas} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full transition-opacity duration-300 ${live ? '' : 'opacity-0'}`} />
      </div>
      <figcaption className="px-4 text-sm text-soft lg:px-0">
        <span>{landing.skylineCaption}</span>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">{shops.map((s) => <li key={s.id} className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-[3px]" style={{ background: s.color.light }} />{s.name}</li>)}</ul>
      </figcaption>
    </figure>
  )
}
