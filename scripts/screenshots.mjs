// Screenshots of the built site, several at a time. Also fails on page errors and sideways overflow.
// Usage: npm run qa:shots -- [--pages /,/app/] [--widths 360,1280] [--themes light,dark] [--out qa]
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { serve } from './serve.mjs'

const option = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return (i < 0 ? fallback : process.argv[i + 1]).split(',') }
const heights = { 360: 740, 768: 1024, 1280: 800, 1920: 1080 }
const [out] = option('out', 'qa')
const jobs = option('pages', '/,/app/,/app/locations/,/app/locations/harbour-street/,/app/products/pumpkin-latte/,/app/your-data/').flatMap((path) =>
  option('widths', '360,768,1280,1920').map(Number).flatMap((width) => option('themes', 'light,dark').map((theme) => ({ path, width, theme }))))

await mkdir(out, { recursive: true })
const site = await serve()
const browser = await chromium.launch({ channel: 'chrome' })
let failed = false
const shoot = async ({ path, width, theme }) => {
  const phone = width < 700
  const context = await browser.newContext({ viewport: { width, height: heights[width] ?? 800 }, isMobile: phone, hasTouch: phone, colorScheme: theme })
  const page = await context.newPage()
  const id = `${path.replace(/^\/|\/$/g, '').replace(/\W+/g, '-') || 'landing'}-${width}-${theme}`
  const problem = (text) => { failed = true; console.log(id, text) }
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) problem(`${m.type()}: ${m.text().slice(0, 300)}`) })
  page.on('response', (r) => { if (r.status() >= 400) problem(`${r.status()} ${r.url()}`) })
  page.on('pageerror', (e) => problem(`page error: ${e.message}`))
  await page.goto(site.url + path.slice(1), { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${out}/${id}-top.png` })
  // Walk down so lazy charts and images load.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.6) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 90)) }
  })
  await page.waitForTimeout(900)
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (wide > 0) problem(`overflows by ${wide}px`)
  const waiting = await page.locator('.waiting').count()
  if (waiting) problem(`${waiting} charts still loading`)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.screenshot({ path: `${out}/${id}-full.png`, fullPage: true })
  await context.close()
}
await Promise.all(Array.from({ length: 8 }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await shoot(job) }))
await browser.close()
site.close()
console.log(failed ? 'Problems found' : 'No overflow, no page errors')
process.exit(failed ? 1 : 0)
