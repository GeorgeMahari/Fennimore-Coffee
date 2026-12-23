// Serves dist the way GitHub Pages does: gzip, short caching, a sub-path and 404.html.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { gzipSync } from 'node:zlib'

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' }
const base = process.env.BASE_PATH ?? '/'
const cache = new Map()

async function load(path) {
  if (!cache.has(path)) {
    const type = types[extname(path)] ?? 'application/octet-stream'
    const body = await readFile(join('dist', path))
    const zip = /html|javascript|css|svg|xml|plain/.test(type)
    cache.set(path, { type, zip, body: zip ? gzipSync(body) : body })
  }
  return cache.get(path)
}

export async function serve() {
  // SITE=https://... checks a published site instead of the local build.
  if (process.env.SITE) return { url: process.env.SITE, close: () => {} }
  // SITE=https://... checks a published site instead of the local build.
  if (process.env.SITE) return { url: process.env.SITE, close: () => undefined }
  const server = createServer(async (request, response) => {
    let path = decodeURIComponent(new URL(request.url, 'http://x').pathname)
    path = path.startsWith(base) ? normalize(path.slice(base.length) || '.').replace(/\\/g, '/') : '../outside'
    if (path === '.' || path.endsWith('/')) path = join(path, 'index.html')
    let file
    let status = 200
    try { if (path.startsWith('..')) throw new Error('outside'); file = await load(path) } catch { file = await load('404.html'); status = 404 }
    response.writeHead(status, { 'content-type': file.type, 'cache-control': 'max-age=600', ...(file.zip && { 'content-encoding': 'gzip' }) })
    response.end(file.body)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { url: `http://127.0.0.1:${server.address().port}${base}`, close: () => { server.closeAllConnections(); server.close() } }
}
