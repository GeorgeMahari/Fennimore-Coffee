import { AnimatePresence, m } from 'motion/react'
import { dismiss, useToasts } from '../lib/toast'
import { Icon } from './Icon'

export function Toasts() {
  const messages = useToasts()
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:items-end">
      <AnimatePresence>
        {messages.map((t) => (
          <m.div key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } }} exit={{ opacity: 0, y: 8, transition: { duration: 0.16 } }}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-control bg-ink py-1 pr-1 pl-4 text-ground shadow-lg">
            <Icon name={t.tone === 'good' ? 'check' : 'alert'} />
            <span className="py-2">{t.text}</span>
            <button type="button" onClick={() => { dismiss(t.id) }} aria-label="Dismiss" className="grid size-11 flex-none place-items-center rounded-control"><Icon name="close" size={18} /></button>
          </m.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
