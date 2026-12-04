// Playwright CLI against a production preview, with the target browser in the foreground.
async root => {
  const browser = root.context().browser()
  const url = await root.evaluate(() => new URL('.', location.href).href)
  const results = []
  for (const quality of ['standard', 'low']) {
    const context = await browser.newContext({ viewport: { width: 1760, height: 792 }, deviceScaleFactor: 1 })
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(20000)
      await page.goto(url)
      await page.locator('#exercise').selectOption('koivula-rural-tour')
      await page.locator('#open-settings').click()
      await page.locator('#graphics-quality').selectOption('standard')
      await page.locator('#settings-mirrors').selectOption(quality)
      await page.locator('#settings form[method="dialog"] button').click()
      await page.locator('#primary').click()
      await page.locator('#mirror-right').waitFor()
      // The road starts straight with the car in motion. Let scenery and shaders warm up.
      await page.waitForFunction(() => parseInt(document.querySelector('#trip').textContent) >= 20)
      const canvas = page.locator('.viewport > canvas')
      const size = await canvas.boundingBox()
      await page.setViewportSize({ width: 1760 + 1280 - Math.round(size.width), height: 792 + 720 - Math.round(size.height) })
      await page.waitForFunction(() => {
        const c = document.querySelector('.viewport > canvas')
        return c.width === 1280 && c.height === 720
      })
      const result = await page.evaluate(async quality => {
        const canvas = document.querySelector('.viewport > canvas')
        const gl = canvas.getContext('webgl2')
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
        const mirrorWidth = quality === 'standard' ? 320 : 160
        const mirrorHeights = [2.55, 3.6].map(aspect => Math.round(mirrorWidth / aspect))
        const distance = () => parseInt(document.querySelector('#trip').textContent)
        // Count colour passes issued for the driving view and each mirror. Idle animation
        // callbacks and shadow maps must not count towards the frame budget.
        const times = [], mirrors = new Map()
        const clear = gl.clear, viewport = gl.viewport, bind = gl.bindFramebuffer
        let target = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
        let [, , width, height] = gl.getParameter(gl.VIEWPORT)
        gl.bindFramebuffer = function(binding, framebuffer) {
          if (binding !== gl.READ_FRAMEBUFFER) target = framebuffer
          return bind.call(this, binding, framebuffer)
        }
        gl.viewport = function(x, y, w, h) {
          width = w
          height = h
          return viewport.call(this, x, y, w, h)
        }
        gl.clear = function(mask) {
          if (mask & gl.COLOR_BUFFER_BIT) {
            if (!target && width === 1280 && height === 720) times.push(performance.now())
            else if (target && width === mirrorWidth && mirrorHeights.includes(height))
              mirrors.set(target, (mirrors.get(target) ?? 0) + 1)
          }
          return clear.call(this, mask)
        }
        const startMetres = distance(), start = performance.now()
        try {
          await new Promise(resolve => setTimeout(resolve, 5000))
          const end = performance.now()
          const intervals = times.map((t, i) => t - (i ? times[i-1] : start))
          intervals.push(end - (times.at(-1) ?? start))
          intervals.sort((a, b) => a - b)
          const seconds = Array.from({ length: 5 }, (_, i) =>
            times.filter(t => t >= start + i * 1000 && t < start + (i + 1) * 1000).length)
          return {
            quality, renderer, pixels: [gl.drawingBufferWidth, gl.drawingBufferHeight],
            metres: distance() - startMetres, frames: times.length, milliseconds: end - start,
            fps: times.length * 1000 / (end - start), slowestSecond: Math.min(...seconds),
            p95Milliseconds: intervals[Math.ceil(intervals.length * .95) - 1],
            mirrorUpdates: [...mirrors.values()],
            visibleMirrors: [...document.querySelectorAll('#mirrors .mirror')].filter(m => m.getClientRects().length).length,
          }
        } finally {
          gl.clear = clear
          gl.viewport = viewport
          gl.bindFramebuffer = bind
        }
      }, quality)
      results.push(result)
    } finally { await context.close() }
  }
  if (results.some(r => r.metres <= 0 || r.visibleMirrors !== 3 || r.mirrorUpdates.length !== 3 ||
      r.mirrorUpdates.some(n => n < (r.quality === 'standard' ? 50 : 25)) ||
      r.slowestSecond < 30 || r.fps < 30 || r.pixels[0] !== 1280 || r.pixels[1] !== 720))
    throw Error('Moving-drive budget failed: ' + JSON.stringify(results))
  return { browser: browser.version(), results }
}
