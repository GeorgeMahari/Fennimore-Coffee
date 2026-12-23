import { useSyncExternalStore } from 'react'

export interface Message { id: number; text: string; tone: 'good' | 'bad' }
let messages: Message[] = []
let next = 1
const none: Message[] = []
const listeners = new Set<() => void>()
const set = (list: Message[]) => { messages = list; listeners.forEach((l) => { l() }) }

export const dismiss = (id: number) => { set(messages.filter((m) => m.id !== id)) }
export function toast(text: string, tone: Message['tone'] = 'good') {
  const id = next++
  set([...messages.slice(-2), { id, text, tone }])
  setTimeout(() => { dismiss(id) }, 5000)
}
export const useToasts = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => messages, () => none)
