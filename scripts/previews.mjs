// Pictures taken from the built site: the landing page preview, the share image and the README screenshots.
// Usage: npm run build, then npm run render:previews, then build again so the new pictures are included.
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { serve } from './serve.mjs'

await mkdir('docs', { recursive: true })
const site = await serve()
const browser = await chromium.launch({ channel: 'chrome' })
const open = async (path, width, height, theme = 'light', scale = 1) => {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: theme, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 })
  const page = await context.newPage()
  await page.goto(site.url + path, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  return page
}
const shot = async (page) => sharp(await page.screenshot())
await Promise.all([
  ...['light', 'dark'].map(async (t) => {
    const picture = await shot(await open('app/', 1440, 1000, t))
    await picture.clone().webp({ quality: 82 }).toFile(`public/media/overview-${t}.webp`)
    await picture.webp({ quality: 85 }).toFile(`docs/overview-${t}.webp`)
  }),
  (async () => {
    const page = await open('', 1200, 630)
    await page.addStyleTag({ content: 'header>div,main>section:not(:first-child),footer,main>section:first-child a,figcaption{display:none!important}main>section:first-child{min-height:0!important;padding-top:0!important}' })
    await page.waitForTimeout(400)
    await (await shot(page)).jpeg({ quality: 86 }).toFile('public/og.jpg')
  })(),
  (async () => { await (await shot(await open('', 1440, 900))).webp({ quality: 85 }).toFile('docs/landing.webp') })(),
  (async () => { await (await shot(await open('app/', 390, 844, 'light', 2))).webp({ quality: 85 }).toFile('docs/phone.webp') })(),
  (async () => {
    const page = await open('app/your-data/', 1440, 1000)
    await page.getByRole('button', { name: 'Try the messy sample file' }).click()
    await page.getByRole('button', { name: 'Build charts' }).click()
    await page.getByRole('heading', { name: 'What stands out' }).waitFor()
    await page.waitForTimeout(6500)
    await (await shot(page)).webp({ quality: 85 }).toFile('docs/your-data.webp')
  })(),
])
await browser.close()
site.close()
