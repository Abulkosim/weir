// Retakes the README screenshots from the demo bridge:
// node scripts/screenshots.mjs [preview-url]
// Without a URL it starts its own dev server (WEIR_SHOTS_PORT, 1439 by default).
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const images = join(root, 'docs', 'images')
const port = Number(process.env.WEIR_SHOTS_PORT ?? 1439)
const given = process.argv[2]?.replace(/\/$/, '')
const base = given ?? `http://127.0.0.1:${port}`

const shots = [
  { name: 'overview', query: 'state=result' },
  { name: 'testing', query: 'state=testing' },
  { name: 'meaning', query: 'state=stutter', open: page => page.locator('.verdict-toggle').click() },
  { name: 'metered', query: 'state=metered', open: page => page.getByRole('button', { name: 'Test again' }).click() },
  { name: 'check', query: 'state=check-isp' },
  { name: 'history', query: 'page=history' },
  { name: 'settings', query: 'page=settings' },
]

const server = given ? null : spawn('pnpm', ['exec', 'vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore', detached: true })
const stopServer = () => { if (server?.pid) try { process.kill(-server.pid) } catch {} }
process.on('exit', stopServer)
for (let tries = 0; ; tries++) {
  try { if ((await fetch(`${base}/?demo=1`)).ok) break } catch {}
  if (tries > 100) throw new Error(`The preview did not answer at ${base}.`)
  await new Promise(resolve => setTimeout(resolve, 200))
}

const browser = await chromium.launch()
for (const { name, query, open } of shots) {
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 420, height: 720 }, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: 'reduce', timezoneId: 'UTC', locale: 'en-GB' })
    const page = await context.newPage()
    await page.clock.setFixedTime(new Date('2026-11-20T20:00:00Z'))
    await page.goto(`${base}/?demo=1&${query}&theme=${theme}`)
    await page.evaluate(() => document.fonts.ready)
    await page.locator('.app-shell .popover').waitFor()
    if (open) await open(page)
    await page.mouse.move(0, 0)
    // The stage around the popover, down to a margin below the "Interface preview" line.
    const ribbon = await page.locator('.preview-ribbon').boundingBox()
    const clip = { x: 0, y: 0, width: 420, height: Math.ceil(ribbon.y + ribbon.height + 24) }
    await page.screenshot({ path: join(images, `${name}-${theme}.png`), clip })
    console.log(`${name}-${theme}.png ${clip.width * 2}×${clip.height * 2}`)
    await context.close()
  }
}
await browser.close()
stopServer()
