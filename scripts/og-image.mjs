// Renders the site's first screen as the 1280×640 social image. Run pnpm build first: node scripts/og-image.mjs site/index.html site/og.png
// The page embeds the built app, which only loads over http, so this serves the site with dist/ at app/, as the Pages workflow publishes it.
import { chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, resolve } from 'node:path'
const [site, out, theme] = process.argv.slice(2)
const roots = { site: resolve(dirname(site)), app: resolve(import.meta.dirname, '../dist') }
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }
const server = createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname))
  const inApp = path.startsWith('/app/')
  const file = join(inApp ? roots.app : roots.site, inApp ? path.slice(4) : path, path.endsWith('/') ? 'index.html' : '')
  try {
    const body = await readFile(file)
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body)
  } catch {
    response.writeHead(404).end()
  }
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1, colorScheme: theme ?? 'light' })
await page.goto(`http://127.0.0.1:${server.address().port}/`)
await page.waitForLoadState('networkidle')
await page.evaluate(() => document.fonts.ready)
await page.waitForFunction(() => [...document.querySelectorAll('.live')].every(frame => frame.classList.contains('ready')))
await page.waitForTimeout(500)
await page.screenshot({ path: out })
await browser.close()
server.close()
