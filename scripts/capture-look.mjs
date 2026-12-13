// Screenshots of the driver's view in a few worlds and weathers, for checking visual changes by eye
// (visual realism backlog B-84…B-96). Usage: npm run build && node scripts/capture-look.mjs [outdir] [exercise ...]
// Optional env: LOOK_QUALITY (low/standard/high), LOOK_DIST, LOOK_FRAMES, LOOK_KEY.
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

const [out = 'output/look', ...picked] = process.argv.slice(2)
const exercises = picked.length ? picked : ['koivula-rain-yield', 'course-braking-wet']
const quality = process.env.LOOK_QUALITY || 'standard'
await mkdir(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, build: { outDir: process.env.LOOK_DIST || 'dist' }, logLevel: 'error' })
const base = `http://127.0.0.1:${server.httpServer.address().port}/`
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await context.addInitScript(() => {
    let pending = [], time = 0
    window.requestAnimationFrame = fn => pending.push(fn)
    window.lookFrames = count => {
      for (let i = 0; i < count; i++) {
        const callbacks = pending
        pending = []
        time += 1000 / 60 + 0.000001
        callbacks.forEach(fn => fn(time))
      }
    }
  })
  const page = await context.newPage()
  page.on('pageerror', error => console.log('page error:', error.message))
  page.on('console', msg => { if (/error/i.test(msg.text())) console.log('console:', msg.text()) })
  const click = id => page.locator('#' + id).evaluate(el => el.click())
  await page.goto(base)
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, { polling: 25 })
  await click('open-settings')
  await page.locator('#graphics-quality').selectOption(quality)
  await page.locator('#settings form[method=dialog] button').evaluate(el => el.click())
  for (const exercise of exercises) {
    await page.locator('#exercise').selectOption(exercise)
    await page.waitForFunction(() => !document.getElementById('primary').disabled, null, { polling: 25 })
    await click('primary')
    // LOOK_KEY holds a key (such as ArrowUp) while LOOK_FRAMES frames run, to see the car moving.
    if (process.env.LOOK_KEY) await page.keyboard.down(process.env.LOOK_KEY)
    await page.evaluate(frames => window.lookFrames(frames), Number(process.env.LOOK_FRAMES || 90))
    if (process.env.LOOK_KEY) await page.keyboard.up(process.env.LOOK_KEY)
    await page.locator('.viewport > canvas').first().screenshot({ path: `${out}/${exercise}-${quality}.png` })
    console.log('saved', exercise)
    await page.reload()
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, { polling: 25 })
  }
} finally {
  await browser.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
