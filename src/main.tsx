import { StrictMode, useEffect } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { markOpened } from './components/Count'
import { remember } from './data/client'
import './styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('No #root element')
const answers = document.getElementById('answers')?.textContent
if (answers) for (const [key, value] of JSON.parse(answers) as [string, unknown][]) remember(key, value)

function Started() {
  useEffect(() => {
    markOpened()
    // From here on React shows the right figures for the address.
    requestAnimationFrame(() => { document.documentElement.classList.remove('pending') })
  }, [])
  return <App />
}
const app = <StrictMode><Started /></StrictMode>
// Built pages arrive prerendered; the dev server sends an empty root.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
