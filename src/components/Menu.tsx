import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

/** A button with a panel that grows out of it. Closes on Escape, on a click elsewhere and when focus leaves. */
export function Menu({ icon, label, value, active, children }: { icon: IconName; label: string; value: string; active: boolean; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  return (
    <div ref={box} className="relative" onBlur={(e) => { if (e.relatedTarget && !box.current?.contains(e.relatedTarget)) setOpen(false) }}>
      <button ref={button} type="button" aria-expanded={open} aria-controls={id} onClick={() => { setOpen(!open) }}
        className={`btn border bg-panel font-medium ${active ? 'border-action' : 'border-edge'} hover:border-action`}>
        <Icon name={icon} size={18} className="text-soft" /><span className="sr-only">{label}: </span>{value}
        <Icon name="down" size={16} className={`text-soft transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id={id} hidden={!open} className="panel absolute top-[calc(100%+6px)] left-0 z-30 w-72 origin-top-left p-2 shadow-xl transition duration-200 ease-out starting:scale-95 starting:opacity-0">
        {children(() => { setOpen(false); button.current?.focus() })}
      </div>
    </div>
  )
}
