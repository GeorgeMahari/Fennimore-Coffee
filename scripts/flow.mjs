// Uses the built site the way a visitor would, several journeys at a time, and scans every page type for accessibility.
// Usage: npm run qa:flow [-- journey ...]   BROWSER=firefox or webkit for other engines (chrome by default)
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { chromium, devices, firefox, webkit } from 'playwright'
import { serve } from './serve.mjs'

const site = await serve()
const engine = process.env.BROWSER ?? 'chrome'
const chrome = engine === 'chrome'
const browser = await (chrome ? chromium.launch({ channel: 'chrome' }) : { firefox, webkit }[engine].launch())
const results = []
const check = (name, ok, detail = '') => { results.push(ok); console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail) }
const open = async (path, { prepare, quiet, ...options } = {}) => {
  const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, colorScheme: 'light', acceptDownloads: true, ...(chrome && { permissions: ['clipboard-read', 'clipboard-write'] }), ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(Number(process.env.TIMEOUT ?? 8000))
  await prepare?.(page)
  page.on('pageerror', (e) => check(`no page error on ${path}`, false, e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !quiet) check(`no console error on ${path}`, false, m.text().slice(0, 300)) })
  await page.goto(site.url + path, { waitUntil: 'load' })
  await page.waitForTimeout(900)
  return page
}
const revenue = async (page) => (await page.getByRole('region', { name: 'Key figures' }).locator('.sr-only').first().textContent()).trim()
const chart = (page, title) => page.locator('section', { has: page.getByRole('heading', { name: title, exact: true }) }).last()
const saved = async (page, act) => { const [file] = await Promise.all([page.waitForEvent('download'), act()]); return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) } }

const journeys = {
  async filters() {
    const page = await open('app/')
    const before = await revenue(page)
    await page.getByRole('button', { name: /^Shops:/ }).click()
    await page.getByRole('checkbox', { name: 'Old Mill' }).check()
    await page.waitForFunction((was) => { const now = document.querySelector('[aria-label="Key figures"] .sr-only')?.textContent; return now && now !== was }, before)
    const mill = await revenue(page)
    check('shop filter changes the figures', mill !== before)
    check('filter is in the address', page.url().endsWith('?shops=old-mill'), page.url())
    await page.keyboard.press('Escape')
    check('Escape closes the menu and returns focus', await page.evaluate(() => document.activeElement?.textContent?.includes('Old Mill')))
    await page.getByRole('button', { name: /^Period:/ }).click()
    await page.getByRole('button', { name: 'Full year' }).click()
    await page.waitForFunction((was) => { const now = document.querySelector('[aria-label="Key figures"] .sr-only')?.textContent; return now && now !== was }, mill)
    check('full year says there is nothing to compare with', (await page.getByText('No earlier data to compare').count()) === 4)
    const year = await revenue(page)
    await page.getByRole('button', { name: 'Copy link' }).click()
    check('copying a link is confirmed', await page.getByText(/Link copied|Copying is blocked/).first().waitFor().then(() => true, () => false))
    const link = chrome ? await page.evaluate(() => navigator.clipboard.readText()) : page.url()
    const other = await open(link.slice(site.url.length))
    await other.waitForFunction((want) => document.querySelector('[aria-label="Key figures"] .sr-only')?.textContent === want, year, { timeout: 5000 }).catch(() => {})
    check('a shared link opens the same view', (await revenue(other)) === year)
    await page.getByRole('button', { name: 'Clear' }).first().click()
    await page.waitForFunction((want) => document.querySelector('[aria-label="Key figures"] .sr-only')?.textContent === want, before)
    check('Clear brings the first view back', true)
  },
  async drilldown() {
    const page = await open('app/')
    const shops = chart(page, 'Sales by shop')
    await shops.scrollIntoViewIfNeeded()
    await page.waitForTimeout(1200)
    const box = await shops.getByRole('img').boundingBox()
    await page.mouse.click(box.x + 190, box.y + box.height / 8)
    await page.waitForURL('**/app/locations/harbour-street/**', { timeout: 4000 }).catch(() => {})
    check('clicking a bar opens the shop', page.url().includes('/app/locations/harbour-street/'), page.url())
    check('focus moves to the new title', await page.waitForFunction(() => document.activeElement?.tagName === 'H1').then(() => true, () => false))
    const products = chart(page, 'Top products')
    await products.getByRole('button', { name: /as a table/ }).click()
    await products.getByRole('link', { name: 'Batch brew' }).click()
    await page.getByRole('heading', { level: 1, name: 'Batch brew' }).waitFor()
    await page.getByRole('heading', { name: 'Bought together' }).waitFor()
    check('the table is a keyboard way to a product', true)
    await page.goBack()
    check('Back returns to the shop', page.url().includes('harbour-street'))
  },
  async zoom() {
    const page = await open('app/', { viewport: { width: 1360, height: 1400 } })
    const c = chart(page, 'Revenue over time')
    await page.waitForTimeout(900)
    const box = await c.getByRole('img').boundingBox()
    // Drag the left handle of the range bar to the middle.
    await page.mouse.move(box.x + 12, box.y + box.height - 18)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 18, { steps: 8 })
    await page.mouse.up()
    const apply = page.getByRole('button', { name: /everywhere$/ })
    await apply.waitFor({ timeout: 3000 }).catch(() => {})
    check('zooming offers to use the range everywhere', await apply.isVisible())
    await apply.click()
    await page.waitForTimeout(300)
    check('the zoomed range becomes the filter', /from=2026-10-\d\d&to=2026-11-30/.test(page.url()), page.url())
  },
  async exports() {
    const page = await open('app/?days=30&shops=old-mill')
    const csv = await saved(page, () => page.getByRole('button', { name: 'Export CSV' }).click())
    const lines = csv.bytes.toString('utf8').replace('\ufeff', '').split('\r\n')
    const sum = lines.slice(1).reduce((s, l) => s + Number(l.split(',').at(-1)), 0)
    await page.waitForTimeout(600)
    check('CSV adds up to the revenue on screen', Math.abs(sum - Number((await revenue(page)).replace(/[$,]/g, ''))) < 1, `${sum} against ${await revenue(page)}`)
    check('CSV holds only the chosen shop', lines.slice(1).every((l) => l.split(',')[1] === 'Old Mill'))
    await page.waitForTimeout(600)
    const png = await saved(page, () => page.getByRole('button', { name: 'Save Revenue over time as PNG' }).click())
    check('chart downloads as PNG', png.name === 'revenue-over-time.png' && png.bytes.subarray(1, 4).toString() === 'PNG' && png.bytes.length > 20_000, `${png.name} ${png.bytes.length}`)
  },
  async upload() {
    const page = await open('app/your-data/')
    const requests = []
    page.on('request', (r) => { if (r.method() !== 'GET' || !r.url().startsWith(site.url) && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) requests.push(r.url()) })
    const input = page.locator('input[type=file]')
    await input.setInputFiles({ name: 'report.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\nsomething') })
    check('a PDF is refused with a reason', await page.getByRole('alert').filter({ hasText: 'does not look like a spreadsheet' }).waitFor({ timeout: 4000 }).then(() => true, () => false))
    await input.setInputFiles({ name: 'sales.csv', mimeType: 'text/csv', buffer: Buffer.from('date,shop,sales\n03/04/2026,<img src=x onerror=alert(1)>,5\n05/04/2026,=HYPERLINK("x"),6\n07/06/2026,B,9\n08/06/2026,B,9') })
    await page.getByRole('button', { name: 'Build charts' }).click()
    check('unclear dates must be answered first', await page.getByText('Choose one to continue.').isVisible())
    await page.getByRole('radio', { name: /month first/ }).check()
    await page.getByRole('button', { name: 'Build charts' }).click()
    await page.getByRole('heading', { name: 'By shop' }).waitFor()
    check('the answer is used', await page.getByText('Mar 4, 2026 to Aug 6, 2026').first().isVisible())
    check('markup in a file stays text', (await page.locator('img[src=x]').count()) === 0)
    const clean = await saved(page, () => page.getByRole('button', { name: 'Clean data as CSV' }).click())
    check('formulas are disarmed in the clean file', clean.bytes.toString().includes(`"'=HYPERLINK`), clean.bytes.toString())
    await page.getByRole('button', { name: 'Other file' }).click()
    await input.setInputFiles('scripts/fixtures/hotel.xlsx')
    await page.getByRole('heading', { name: 'Did we get this right?' }).waitFor()
    const picked = await page.locator('select').evaluateAll((all) => all.map((s) => s.selectedOptions[0].textContent))
    check('Excel columns are recognised', picked.join('|') === 'Booking date|Amount paid|Room type', picked.join('|'))
    await page.getByRole('button', { name: 'Build charts' }).click()
    check('Excel file becomes charts', await page.getByText('240 rows read').waitFor({ timeout: 4000 }).then(() => true, () => false))
    await page.waitForTimeout(800)
    check('nothing is sent anywhere', requests.length === 0, requests.join(', '))
  },
  async phone() {
    const page = await open('app/', { viewport: { width: 360, height: 740 }, ...(engine !== 'firefox' && { isMobile: true }), hasTouch: true })
    const before = await revenue(page)
    await page.getByRole('button', { name: 'Last 90 days' }).tap()
    await page.getByRole('dialog').getByRole('checkbox', { name: 'Bakery' }).check()
    await page.getByRole('button', { name: 'Show results' }).tap()
    const changed = await page.waitForFunction((was) => { const now = document.querySelector('[aria-label="Key figures"] .sr-only')?.textContent; return now && now !== was }, before).then(() => true, () => false)
    check('filters work in the phone sheet', changed && page.url().includes('categories=bakery'))
    await page.getByRole('navigation', { name: 'Main' }).last().getByRole('link', { name: 'Shops' }).tap()
    check('the bottom bar changes pages', await page.getByRole('heading', { level: 1, name: 'Shops' }).waitFor({ timeout: 3000 }).then(() => true, () => false))
  },
  async preferences() {
    const page = await open('app/')
    await page.getByRole('button', { name: 'Use dark theme' }).last().click()
    await page.getByRole('button', { name: 'Collapse sidebar' }).click()
    await page.reload()
    check('theme and sidebar are remembered', await page.evaluate(() => document.documentElement.dataset.theme === 'dark' && document.documentElement.dataset.sidebar === 'narrow'))
    const none = await open('app/?from=2025-12-01&to=2025-12-01&categories=cold&shops=old-mill')
    check('a one-day view does not break', !(await none.locator('main').textContent()).match(/NaN|Infinity|undefined/))
    const calm = await open('', { reducedMotion: 'reduce' })
    await calm.waitForTimeout(1200)
    check('reduced motion keeps the still picture', await calm.evaluate(() => getComputedStyle(document.querySelector('figure canvas')).opacity === '0'))
    const landing = await open('')
    await landing.getByRole('link', { name: 'Open dashboard' }).first().click()
    check('landing opens the dashboard', await landing.getByRole('heading', { level: 1, name: 'Overview' }).waitFor({ timeout: 4000 }).then(() => true, () => false))
    check('focus follows to the dashboard title', await landing.waitForFunction(() => document.activeElement?.tagName === 'H1').then(() => true, () => false))
  },
}
const pages = (await readFile('dist/sitemap.xml', 'utf8')).match(/<loc>[^<]+/g).map((l) => new URL(l.slice(5)).pathname.slice(new URL(site.url).pathname.length))
Object.assign(journeys, {
  async 'every page'() {
    const list = [...pages]
    let count = 0
    await Promise.all([1, 2, 3].map(async () => {
      for (let path = list.shift(); path !== undefined; path = list.shift()) {
        const page = await open(path)
        const titles = await page.locator('h1').count(), broken = (await page.locator('main').textContent()).match(/NaN|Infinity|undefined/)
        if (titles === 1 && !broken) count++
        else console.log('     ', path, titles, 'titles', broken?.[0] ?? '')
        await page.context().close()
      }
    }))
    check(`all ${pages.length} pages open directly`, count === pages.length, String(count))
  },
  async 'blocked features'() {
    const noWorker = await open('app/', { prepare: (p) => p.addInitScript(() => { window.Worker = function () { throw new Error('blocked') } }) })
    const before = await revenue(noWorker)
    await noWorker.getByRole('button', { name: /^Shops:/ }).click()
    await noWorker.getByRole('checkbox', { name: 'Old Mill' }).check()
    check('filters work without workers', await noWorker.waitForFunction((was) => { const now = document.querySelector('[aria-label="Key figures"] .sr-only')?.textContent; return now && now !== was }, before).then(() => true, () => false))
    const deadWorker = await open('app/?days=30', { quiet: true, prepare: (p) => p.route(/worker-.*\.js/, (r) => r.abort()) })
    check('figures load when the worker file fails', await deadWorker.waitForFunction((was) => { const now = document.querySelector('[aria-label="Key figures"] .sr-only')?.textContent; return now && now !== was }, before).then(() => true, () => false))
    const noStorage = await open('app/', { prepare: (p) => p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } }) }) })
    await noStorage.getByRole('button', { name: 'Use dark theme' }).last().click()
    check('theme works without storage', await noStorage.evaluate(() => document.documentElement.dataset.theme === 'dark'))
    const noReader = await open('app/your-data/', { quiet: true, prepare: (p) => p.route(/worker-.*\.js/, (r) => r.abort()) })
    for (const time of ['first', 'second']) {
      await noReader.locator('input[type=file]').setInputFiles({ name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from('Date,Amount\n2026-01-01,5\n') })
      await noReader.waitForTimeout(700)
      check(`a stopped file reader is explained, ${time} try`, await noReader.getByText('The file reader stopped').first().isVisible())
    }
    const noCharts = await open('app/', { quiet: true, prepare: (p) => p.route(/engine-.*\.js/, (r) => r.abort()) })
    await noCharts.getByText('The chart could not be loaded').first().waitFor().catch(() => {})
    check('a missing chart file is explained', await noCharts.getByText('The chart could not be loaded').first().isVisible())
    const noPage = await open('', { quiet: true, prepare: (p) => p.route(/Dashboard-.*\.js/, (r) => r.abort()) })
    await noPage.getByRole('link', { name: 'Open dashboard' }).first().click()
    check('a missing page file offers a reload', await noPage.getByRole('button', { name: 'Reload the page' }).waitFor().then(() => true, () => false))
    const plain = await open('app/', { javaScriptEnabled: false })
    check('figures and findings show without JavaScript', await plain.getByText('Worth knowing').isVisible() && await plain.getByText('$582,882').first().isVisible())
    const no3d = await open('', { prepare: (p) => p.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return String(t).startsWith('webgl') ? null : get.call(this, t, ...a) } }) })
    await no3d.waitForTimeout(1000)
    check('without WebGL the still picture stays', await no3d.evaluate(() => { const i = document.querySelector('picture img'); return i.naturalWidth > 0 && getComputedStyle(i).opacity === '1' }))
  },
  async 'slow connection'() {
    for (const path of ['', 'app/', 'app/?days=30', 'app/locations/old-mill/']) {
      // Notes every moment at which the finished page is taken off the screen.
      const page = await open(path, { prepare: async (p) => {
        await p.route(/\.js$/, async (r) => { await new Promise((done) => setTimeout(done, 700)); await r.continue() })
        await p.addInitScript(() => {
          window.gone = 0
          document.addEventListener('DOMContentLoaded', () => { new MutationObserver(() => { if (!document.querySelector('h1')) window.gone++ }).observe(document.body, { childList: true, subtree: true }) })
        })
      } })
      await page.waitForTimeout(2500)
      check(`/${path} stays on screen while scripts load`, await page.evaluate(() => window.gone === 0 && document.querySelectorAll('h1').length === 1))
    }
  },
  async devices() {
    const names = engine === 'webkit' ? ['iPhone SE', 'iPhone 14', 'iPhone 14 landscape', 'iPad Pro 11'] : engine === 'chrome' ? ['Pixel 7', 'Galaxy S9+', 'Pixel 7 landscape', 'Galaxy Tab S4'] : []
    for (const name of names) {
      const device = { ...devices[name], defaultBrowserType: undefined }
      for (const path of ['', 'app/', 'app/locations/old-mill/', 'app/your-data/']) {
        const page = await open(path, device)
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.7) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)) } })
        await page.waitForTimeout(500)
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        // Charts that were scrolled past quickly load once the page stops at them.
        for (let i = 0; i < 10 && await page.locator('.waiting').count(); i++) {
          await page.evaluate(() => document.querySelector('.waiting')?.scrollIntoView({ block: 'center', behavior: 'instant' }))
          await page.waitForTimeout(800)
        }
        const waiting = await page.locator('.waiting').count()
        check(`${name} /${path}`, wide <= 0 && !waiting, `${wide}px too wide, ${waiting} charts waiting`)
        await page.context().close()
      }
    }
  },
})
for (const theme of ['light', 'dark']) {
  journeys[`accessibility ${theme}`] = async () => {
    for (const path of ['', 'app/', 'app/locations/', 'app/locations/old-mill/', 'app/products/latte/', 'app/your-data/']) {
      const page = await open(path, { colorScheme: theme, reducedMotion: 'reduce' })
      const { violations } = await new AxeBuilder({ page }).analyze()
      check(`axe ${theme} /${path}`, !violations.length, violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' ; ')}`).join('\n     '))
      if (path === 'app/your-data/') {
        await page.getByRole('button', { name: 'Try the messy sample file' }).click()
        await page.getByRole('button', { name: 'Build charts' }).waitFor()
        const one = await new AxeBuilder({ page }).analyze()
        await page.getByRole('button', { name: 'Build charts' }).click()
        await page.getByRole('heading', { name: 'Cleaning report' }).waitFor()
        await page.waitForTimeout(700)
        const two = await new AxeBuilder({ page }).analyze()
        const all = [...one.violations, ...two.violations]
        check(`axe ${theme} upload steps`, !all.length, all.map((v) => `${v.id}: ${v.nodes[0].target}`).join(', '))
      }
      await page.context().close()
    }
  }
}
const only = process.argv.slice(2)
const queue = Object.entries(journeys).filter(([name]) => !only.length || only.includes(name))
await Promise.all(Array.from({ length: Number(process.env.PARALLEL ?? 5) }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) { const [name, run] = next; try { await run() } catch (e) { check(`journey "${name}"`, false, e.message.slice(0, 500)) } }
}))
await browser.close()
site.close()
const failed = results.filter((r) => !r).length
console.log(failed ? `${failed} of ${results.length} checks failed` : `All ${results.length} checks passed`)
process.exit(failed ? 1 : 0)
