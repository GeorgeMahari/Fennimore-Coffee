import { animate } from 'motion'
import { useEffect, useRef } from 'react'
import { reducedMotion } from '../lib/prefs'

/** Prerendered numbers are already on screen, so only pages opened later count up from zero. */
let opened = false
export const markOpened = () => { opened = true }

export function Count({ value, format }: { value: number; format: (n: number) => string }) {
  const el = useRef<HTMLSpanElement>(null)
  const shown = useRef(opened ? 0 : value)
  useEffect(() => {
    const from = shown.current
    if (from === value) return
    if (reducedMotion()) { shown.current = value; if (el.current) el.current.textContent = format(value); return }
    const run = animate(from, value, { duration: from === 0 ? 0.9 : 0.4, ease: [0.22, 1, 0.36, 1], onUpdate: (n) => { shown.current = n; if (el.current) el.current.textContent = format(n) } })
    return () => { run.stop() }
  }, [value, format])
  // Screen readers get the final number, not the counting.
  return <><span className="sr-only">{format(value)}</span><span ref={el} aria-hidden="true" suppressHydrationWarning>{format(value)}</span></>
}
