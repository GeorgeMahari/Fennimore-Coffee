// Writes one static HTML file per page, with meta tags, plus sitemap, robots.txt and 404.html.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const { render, seo, brand, colors, pages } = await import(pathToFileURL('dist-ssr/entry-server.js').href)
const base = process.env.BASE_PATH ?? '/'
const site = (process.env.SITE_URL ?? brand.siteUrl).replace(/\/$/, '') + base
const assets = await readdir('dist/assets')
const template = await readFile('dist/index.html', 'utf8')

const asset = (start, end) => {
  const found = assets.find((f) => f.startsWith(start) && f.endsWith(end))
  if (!found) throw new Error(`No asset like ${start}*${end}`)
  return `${base}assets/${found}`
}
const css = await readFile(`dist/assets/${assets.find((f) => f.startsWith('index') && f.endsWith('.css'))}`, 'utf8')
// Inline the stylesheet: it is small and would otherwise delay the first paint.
const shell = template.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`)
if (shell === template) throw new Error('Stylesheet link not found in dist/index.html')

const fonts = ['bricolage-grotesque-latin-wght', 'hanken-grotesk-latin-wght'].map((f) => `<link rel="preload" href="${asset(f, '.woff2')}" as="font" type="font/woff2" crossorigin />`)
const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

for (const page of pages) {
  const { html, answers } = await render(page.path)
  const url = site + page.path.slice(1)
  const head = [
    `<title>${escape(page.title)}</title>`,
    `<meta name="description" content="${escape(page.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${escape(brand.name)}" />`,
    `<meta property="og:title" content="${escape(page.title)}" />`,
    `<meta property="og:description" content="${escape(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${site}og.jpg" />`,
    '<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${escape(seo.title)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    ...fonts,
    `<link rel="modulepreload" href="${asset(page.path === '/' ? 'Landing' : 'Dashboard', '.js')}" />`,
  ].join('\n    ')
  const folder = `dist${page.path}`
  await mkdir(folder, { recursive: true })
  await writeFile(`${folder}index.html`, shell.replace('<!--head-->', () => head).replace('<!--app-->', () => html).replace('<!--data-->', () => `<script type="application/json" id="answers">${answers}</script>`))
}
const c = colors.light
await writeFile('dist/404.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Page not found | ${escape(brand.name)}</title><body style="font:18px/1.5 system-ui;margin:15vh auto;max-width:32rem;padding:0 1.5rem;background:${c.ground};color:${c.ink}"><h1>There is no page here</h1><p>The address may be old or mistyped.</p><p><a style="color:${c.action}" href="${base}app/">Open the overview</a></p>`)
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${site}${p.path.slice(1)}</loc></url>`).join('\n')}\n</urlset>\n`)
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}sitemap.xml\n`)
await writeFile('dist/.nojekyll', '')
await rm('dist-ssr', { recursive: true })
console.log(`Prerendered ${pages.length} pages and 404.html`)
