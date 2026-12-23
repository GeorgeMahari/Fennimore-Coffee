import { StrictMode } from 'react'
import { prerenderToNodeStream } from 'react-dom/static'
import { App } from './App'
import { brand, colors, seo } from './content'
import { keyOf, remember } from './data/client'
import { generate } from './data/generate'
import { landingFigures } from './data/landing'
import { computeView, type Filter } from './data/query'
import type { Request } from './data/answer'
import { readFilter } from './lib/filters'
import { setServerPlace } from './lib/router'
import { pages } from './routes'

export { brand, colors, pages, seo }

const data = generate()

/** The question each page asks on its first render. Must match what the page passes to useView. */
function firstQuestion(path: string): Request | null {
  if (path === '/') return { type: 'landing' }
  if (path === '/app/your-data/') return null
  const base = readFilter('')
  const [, , kind, id] = path.split('/')
  const filter: Filter = !id ? base : kind === 'locations' ? { ...base, shops: [id] } : { ...base, product: id }
  return { type: 'view', filter }
}

export async function render(path: string) {
  const question = firstQuestion(path)
  const answers: [string, unknown][] = []
  if (question) {
    const value = question.type === 'landing' ? landingFigures(data) : question.type === 'view' ? computeView(data, question.filter) : null
    answers.push([keyOf(question), value])
    remember(keyOf(question), value)
  }
  setServerPlace(path)
  const { prelude } = await prerenderToNodeStream(<StrictMode><App /></StrictMode>)
  let html = ''
  for await (const chunk of prelude) html += String(chunk)
  if (question?.type === 'view' && html.includes('Loading figures')) throw new Error(`${path} was prerendered without its figures`)
  return { html, answers: JSON.stringify(answers).replace(/</g, '\\u003c') }
}
