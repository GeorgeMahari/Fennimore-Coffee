// Lighthouse on the built site, mobile preset, the run with the median performance score. Usage: npm run qa:lighthouse [runs] [path ...]
import { launch } from 'chrome-launcher'
import lighthouse from 'lighthouse'
import { serve } from './serve.mjs'

const [runs = '5', ...given] = process.argv.slice(2)
const paths = given.length ? given.map((p) => (p === '/' ? '' : p)) : ['']
const site = await serve()
const chrome = await launch({ chromeFlags: ['--headless=new'] })
let low = false
for (const path of paths) {
  const results = []
  for (let i = 0; i < Number(runs); i++) {
    const { lhr } = await lighthouse(site.url + path, { port: chrome.port, logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] })
    results.push(lhr)
  }
  const lhr = results.toSorted((a, b) => a.categories.performance.score - b.categories.performance.score)[Math.floor(results.length / 2)]
  const categories = Object.values(lhr.categories)
  low ||= categories.some((c) => c.score < 0.9)
  console.log(`/${path}`, categories.map((c) => `${c.title} ${Math.round(c.score * 100)}`).join(', '))
  console.log('   performance of each run:', results.map((r) => Math.round(r.categories.performance.score * 100)).join(', '), '| machine benchmark:', Math.round(lhr.environment.benchmarkIndex))
  console.log('  ', ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'total-byte-weight'].map((id) => `${lhr.audits[id].title}: ${lhr.audits[id].displayValue}`).join(', '))
}
try { chrome.kill() } catch { /* Windows can hold the temporary profile for a moment */ }
site.close()
process.exit(low ? 1 : 0)
