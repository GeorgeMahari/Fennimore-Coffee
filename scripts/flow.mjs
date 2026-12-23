// Uses the built site the way a visitor would, several journeys at a time, and scans every page type for accessibility.
// Usage: npm run qa:flow [-- journey ...]
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'
import { serve } from './serve.mjs'

const site = await serve()
const browser = await chromium.launch({ channel: 'chrome' })
const results = []
const check = (name, ok, detail = '') => { results.push(ok); console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail) }
const open = async (path, options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, colorScheme: 'light', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => check(`no page error on ${path}`, false, e.message))
  page.on('console', (m) => { if (m.type() === 'error') check(`no console error on ${path}`, false, m.text().slice(0, 300)) })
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
    await page.waitForFunction((was) => document.querySelector('[aria-label="Key figures"] .sr-only').textContent !== was, before)
    const mill = await revenue(page)
    check('shop filter changes the figures', mill !== before)
    check('filter is in the address', page.url().endsWith('?shops=old-mill'), page.url())
    await page.keyboard.press('Escape')
    check('Escape closes the menu and returns focus', await page.evaluate(() => document.activeElement?.textContent?.includes('Old Mill')))
    await page.getByRole('button', { name: /^Period:/ }).click()
    await page.getByRole('button', { name: 'Full year' }).click()
    await page.waitForFunction((was) => document.querySelector('[aria-label="Key figures"] .sr-only').textContent !== was, mill)
    check('full year says there is nothing to compare with', (await page.getByText('No earlier data to compare').count()) === 4)
    const year = await revenue(page)
    await page.getByRole('button', { name: 'Copy link' }).click()
    const link = await page.evaluate(() => navigator.clipboard.readText())
    const other = await open(link.slice(site.url.length))
    await other.waitForFunction((want) => document.querySelector('[aria-label="Key figures"] .sr-only')?.textContent === want, year, { timeout: 5000 }).catch(() => {})
    check('a shared link opens the same view', (await revenue(other)) === year)
    await page.getByRole('button', { name: 'Clear' }).first().click()
    await page.waitForFunction((want) => document.querySelector('[aria-label="Key figures"] .sr-only').textContent === want, before)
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
    check('focus moves to the new title', await page.evaluate(() => document.activeElement?.tagName === 'H1'))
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
    const page = await open('app/', { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })
    const before = await revenue(page)
    await page.getByRole('button', { name: 'Last 90 days' }).tap()
    await page.getByRole('dialog').getByRole('checkbox', { name: 'Bakery' }).check()
    await page.getByRole('button', { name: 'Show results' }).tap()
    await page.waitForTimeout(900)
    check('filters work in the phone sheet', page.url().includes('categories=bakery') && (await revenue(page)) !== before)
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
  },
}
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
await Promise.all(Object.entries(journeys).filter(([name]) => !only.length || only.includes(name)).map(async ([name, run]) => { try { await run() } catch (e) { check(`journey "${name}"`, false, e.message.slice(0, 500)) } }))
await browser.close()
site.close()
const failed = results.filter((r) => !r).length
console.log(failed ? `${failed} of ${results.length} checks failed` : `All ${results.length} checks passed`)
process.exit(failed ? 1 : 0)
