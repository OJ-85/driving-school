// Playwright CLI against a production preview, with the target browser in the foreground.
async (root, onMeasurement, base) => {
  const browser = base ? root : root.context().browser()
  const url = base ?? await root.evaluate(() => new URL('.', location.href).href)
  const results = []
  for (const quality of ['standard', 'low']) {
    const context = await browser.newContext({ viewport: { width: 1760, height: 792 }, deviceScaleFactor: 1 })
    try {
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.setDefaultTimeout(20000)
      await page.goto(url)
      await page.locator('#startup').waitFor({state:'hidden'})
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
      await page.bringToFront()
      const result = await page.evaluate(async quality => {
        const canvas = document.querySelector('.viewport > canvas')
        const gl = canvas.getContext('webgl2')
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown'
        const mirrorWidth = quality === 'standard' ? 320 : 160
        const mirrorHeights = [2.55, 3.6].map(aspect => Math.round(mirrorWidth / aspect))
        const distance = () => parseInt(document.querySelector('#trip').textContent)
        // Count colour passes issued for the driving view and each mirror. Idle animation
        // callbacks and shadow maps must not count towards the frame budget.
        const times = [], mirrors = new Map(), longTasks = []
        const observer = PerformanceObserver.supportedEntryTypes.includes('longtask') ?
          new PerformanceObserver(entries => longTasks.push(...entries.getEntries())) : undefined
        const visible = () => [...document.querySelectorAll('#mirrors .mirror')].filter(m => {
          const r = m.getBoundingClientRect()
          return r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= innerWidth &&
            r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(m).visibility === 'visible'
        }).length
        let visibleMirrors = visible(), foreground = !document.hidden
        const checkVisibility = () => {
          visibleMirrors = Math.min(visibleMirrors,visible())
          foreground &&= !document.hidden
        }
        document.addEventListener('visibilitychange',checkVisibility)
        const monitor = setInterval(checkVisibility,250)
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
            else if (target && width === mirrorWidth && mirrorHeights.includes(height)) {
              if (!mirrors.has(target)) mirrors.set(target, [])
              mirrors.get(target).push(performance.now())
            }
          }
          return clear.call(this, mask)
        }
        const startMetres = distance(), start = performance.now()
        observer?.observe({type:'longtask'})
        try {
          do {
            await new Promise(resolve => setTimeout(resolve, Math.ceil(5000 - (performance.now() - start))))
          } while (performance.now()-start < 5000)
          const end = performance.now()
          const intervals = [...times,end].map((t, i) => t - (i ? times[i-1] : start))
          const pauses = intervals.flatMap((duration,i)=>duration>=100 ?
            [{atMilliseconds:(i?times[i-1]:start)-start,duration}] : [])
          if (observer) longTasks.push(...observer.takeRecords())
          intervals.sort((a, b) => a - b)
          checkVisibility()
          const perSecond = samples => Array.from({ length: 5 }, (_, i) =>
            samples.filter(t => t >= start + i * 1000 && t < start + (i + 1) * 1000).length)
          const seconds = perSecond(times)
          return {
            quality, renderer, pixels: [gl.drawingBufferWidth, gl.drawingBufferHeight], seconds,
            exercise: document.querySelector('#exercise').value, foreground, contextLost: gl.isContextLost(),
            metres: distance() - startMetres, frames: times.length, milliseconds: end - start,
            fps: times.length * 1000 / (end - start), slowestSecond: Math.min(...seconds),
            longestFrameMilliseconds: intervals.at(-1),
            pauses, longTasks: observer ? longTasks.map(t=>({atMilliseconds:t.startTime-start,duration:t.duration})) : null,
            p95Milliseconds: intervals[Math.ceil(intervals.length * .95) - 1],
            mirrorUpdates: [...mirrors.values()].map(samples => samples.length),
            mirrorSeconds: [...mirrors.values()].map(perSecond), visibleMirrors,
          }
        } finally {
          observer?.disconnect()
          clearInterval(monitor)
          document.removeEventListener('visibilitychange',checkVisibility)
          gl.clear = clear
          gl.viewport = viewport
          gl.bindFramebuffer = bind
        }
      }, quality)
      if (errors.length) throw Error(errors.join(' | '))
      results.push(result)
      if (typeof onMeasurement === 'function') onMeasurement(result)
    } finally { await context.close() }
  }
  if (typeof onMeasurement !== 'function' && results.some(r => r.metres <= 0 || !r.foreground || r.contextLost ||
      r.visibleMirrors !== 3 || r.mirrorUpdates.length !== 3 ||
      r.mirrorUpdates.some(n => n < (r.quality === 'standard' ? 50 : 25)) ||
      r.slowestSecond < 30 || r.fps < 30 || r.pixels[0] !== 1280 || r.pixels[1] !== 720))
    throw Error('Moving-drive budget failed: ' + JSON.stringify(results))
  return { browser: browser.version(), results }
}
