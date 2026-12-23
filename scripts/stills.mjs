// Renders the still of the 3D skyline from the same model and data as the live scene. Usage: npm run render:stills
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { createServer } from 'vite'

await mkdir('public/media', { recursive: true })
const server = await createServer({ server: { port: 5198, watch: null }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error('page error:', e.message))
  await page.goto('http://localhost:5198/scripts/stills/index.html')
  await page.waitForFunction(() => window.ready)
  const png = Buffer.from((await page.evaluate(() => window.renderStill(2400, 1600))).split(',')[1], 'base64')
  await Promise.all([480, 800, 1200, 1600].flatMap((w) => [
    sharp(png).resize(w).avif({ quality: 58 }).toFile(`public/media/skyline-${w}.avif`),
    sharp(png).resize(w).webp({ quality: 82 }).toFile(`public/media/skyline-${w}.webp`),
  ]))
} finally {
  await browser.close()
  await server.close()
}
