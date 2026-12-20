// Playwright CLI against a production preview, with the target browser in the foreground.
async (root, onMeasurement, base, exercise = 'koivula-rural-tour', duration = exercise === 'metsatie-night-meeting' ? 13 : 5) => {
  const browser = base ? root : root.context().browser()
  const url = base ?? await root.evaluate(() => new URL('.', location.href).href)
  const results = []
  const exam = exercise === 'koivula-exam-route'
  const free = exercise === 'koivula-free-drive-v1'
  const kamppi = exercise === 'helsinki-kamppi-v1-station'
  const night = exercise === 'metsatie-night-meeting'
  for (const quality of ['standard', 'low']) {
    const context = await browser.newContext({ viewport: { width: 1760, height: 792 }, deviceScaleFactor: 1 })
    try {
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.setDefaultTimeout(20000)
      // Use the same tyre inspection as the short-exam browser fixture.
      if (exam) await page.addInitScript(() => {
        const random = crypto.getRandomValues.bind(crypto)
        crypto.getRandomValues = array => array instanceof Uint32Array && array.length === 1 ? array.fill(0) : random(array)
      })
      await page.goto(url)
      await page.locator('#startup').waitFor({state:'hidden'})
      if (exam) {
        await page.locator('#exam-mode').click()
        await page.locator('#exam-format').selectOption('short')
      } else if (free) {
        await page.locator('#free-mode').click()
        await page.locator('#free-destination').selectOption('1')
        await page.locator('#free-traffic-density').selectOption('busy')
      } else await page.locator('#exercise').selectOption(exercise)
      await page.locator('#open-settings').click()
      await page.locator('#graphics-quality').selectOption('standard')
      await page.locator('#settings-mirrors').selectOption(quality)
      await page.locator('#settings form[method="dialog"] button').click()
      await page.locator('#primary').click()
      if (exam) {
        await page.getByRole('button',{name:'Kierrä auto ja katso renkaat',exact:true}).click()
        await page.locator('[data-cabin="approve-component"]').click()
        await page.locator('[data-cabin="finish"]').click()
        await page.getByRole('heading',{name:'Koivulan koereitti',exact:true}).waitFor()
        await page.locator('#primary').click()
      }
      if (kamppi) {
        // The drivable corridor appears before the surrounding OSM district.
        await page.waitForFunction(() => Number(document.querySelector('.viewport > canvas').dataset.districtTiles) > 0)
      }
      if (exam || free || kamppi) {
        // Pulse the normal accelerator on the real-time clock. Stay on
        // the first block in town, or let the exam pedestrian cross.
        await page.evaluate(target => {
          let held = false
          setInterval(() => {
            const down = Number(document.querySelector('#speed').textContent) < target
            if (down === held) return
            held = down
            window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup',{code:'ArrowUp',bubbles:true}))
          },50)
        },free ? 22 : 16)
      }
      await page.locator('#mirror-right').waitFor()
      if (exercise === 'course-start-stop') {
        await page.keyboard.down('ArrowDown')
        await page.keyboard.press('Digit8')
        await page.locator('#gear').filter({hasText:'D'}).waitFor()
        await page.keyboard.up('ArrowDown')
        await page.keyboard.down('ArrowUp')
        await page.waitForFunction(() => Number(document.querySelector('#speed').textContent) >= 12)
        await page.keyboard.up('ArrowUp')
      } else if (night) {
        await page.keyboard.press('KeyH')
        await page.keyboard.down('ArrowUp')
        await page.locator('#beam').filter({hasText:'Lähivalot'}).waitFor()
        await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=42)
      } else if (free || kamppi) {
        await page.waitForFunction(speed => Number(document.querySelector('#speed').textContent) >= speed, free ? 20 : 15)
      } else if (exercise === 'koivula-school-zone') {
        // Coast from the initial 40 zone through the school entrance.
        await page.locator('#speed-limit').filter({hasText:'40'}).waitFor()
      } else {
        await page.waitForFunction(m => parseInt(document.querySelector('#trip').textContent) >= m, exam ? 8 : 20)
      }
      const canvas = page.locator('.viewport > canvas')
      const size = await canvas.boundingBox()
      await page.setViewportSize({ width: 1760 + 1280 - Math.round(size.width), height: 792 + 720 - Math.round(size.height) })
      await page.waitForFunction(() => {
        const c = document.querySelector('.viewport > canvas')
        return c.width === 1280 && c.height === 720
      })
      await page.bringToFront()
      const result = await page.evaluate(async ({quality,duration}) => {
        const canvas = document.querySelector('.viewport > canvas')
        const gl = canvas.getContext('webgl2')
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown'
        const mirrorWidth = quality === 'standard' ? 320 : 160
        const mirrorHeights = [2.55, 3.6].map(aspect => Math.round(mirrorWidth / aspect))
        // In standalone modes the hidden picker still holds the previous solo choice.
        const exam = document.querySelector('#exam-mode').getAttribute('aria-pressed') === 'true'
        const free = document.querySelector('#free-mode').getAttribute('aria-pressed') === 'true'
        const exercise = exam ? 'koivula-exam-route' : free ? 'koivula-free-drive-v1' : document.querySelector('#exercise').value
        const stage = document.querySelector('#stage').textContent
        const street = document.querySelector('#place').textContent
        let active = true
        const school = exercise === 'koivula-school-zone'
        const night = exercise === 'metsatie-night-meeting'
        const beam = document.querySelector('#beam')
        const dipped = night && beam.textContent === 'Lähivalot'
        const kamppi = exercise === 'helsinki-kamppi-v1-station'
        let minimumTiles = Number(canvas.dataset.districtTiles)
        const speed = document.querySelector('#speed')
        let minimumKmh = Number(speed.textContent)
        // The stopping drill counts down to the bay. Koulukatu has no odometer,
        // so verify progress by the change of speed limit at the school entrance.
        const progress = () => {
          if (night) return null
          if (free || kamppi) {
            const cue = document.querySelector('#description').textContent
            const match = cue.match(/ · (\d+) m · /)
            if (!match) throw Error('Missing approach distance: '+cue)
            return -Number(match[1])
          }
          if (school) return Number(document.querySelector('#speed-limit').textContent)
          if (exercise === 'course-start-stop') {
            const cue = document.querySelector('#description').textContent
            const match = cue.match(/(\d+) m\./)
            if (!match) throw Error('Missing distance to the stopping bay: '+cue)
            return -Number(match[1])
          }
          return parseInt(document.querySelector('#trip').textContent)
        }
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
          if (night) active &&= document.querySelector('#drive-panel').dataset.mode === 'drive' &&
            document.querySelector('#exercise').value === exercise && !beam.hidden &&
            document.querySelector('#place').textContent === street
          if (kamppi) {
            minimumTiles = Math.min(minimumTiles,Number(canvas.dataset.districtTiles))
            active &&= document.querySelector('#drive-panel').dataset.mode === 'drive' &&
              document.querySelector('#exercise').value === exercise &&
              document.querySelector('#place').textContent === street &&
              !document.querySelector('#kallio-drive-credit').hidden
          }
          if (free) active &&= document.querySelector('#drive-panel').dataset.mode === 'drive' &&
            document.querySelector('#free-mode').getAttribute('aria-pressed') === 'true' &&
            document.querySelector('#free-destination').value === '1' &&
            document.querySelector('#place').textContent === street
          if (exam) active &&= document.querySelector('#drive-panel').dataset.mode === 'drive' &&
            document.querySelector('#exam-mode').getAttribute('aria-pressed') === 'true' &&
            document.querySelector('#exam-format').value === 'short' &&
            document.querySelector('#title').textContent === 'Koivulan koereitti' &&
            document.querySelector('#stage').textContent === stage && document.querySelector('#place').textContent === street &&
            !document.querySelector('#trip').hidden
        }
        checkVisibility()
        document.addEventListener('visibilitychange',checkVisibility)
        const monitor = setInterval(checkVisibility,250)
        const clear = gl.clear, viewport = gl.viewport, bind = gl.bindFramebuffer, link = gl.linkProgram
        let mirrorLinks = 0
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
        if (night) gl.linkProgram = function(program) {
          if (target && width === mirrorWidth && mirrorHeights.includes(height)) mirrorLinks++
          return link.call(this,program)
        }
        gl.clear = function(mask) {
          if (mask & gl.COLOR_BUFFER_BIT) {
            if (!target && width === 1280 && height === 720) {
              times.push(performance.now())
              minimumKmh = Math.min(minimumKmh,Number(speed.textContent))
            } else if (target && width === mirrorWidth && mirrorHeights.includes(height)) {
              if (!mirrors.has(target)) mirrors.set(target, [])
              mirrors.get(target).push(performance.now())
            }
          }
          return clear.call(this, mask)
        }
        try {
          const initial = progress(), start = performance.now()
          observer?.observe({type:'longtask'})
          if (night) {
            // At 43 km/h the meeting occurs about nine seconds from departure.
            // Restore main beam after the pass and report the pedestrian ahead.
            const press = code => {
              for (const type of ['keydown','keyup']) window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}))
            }
            await new Promise(resolve=>setTimeout(resolve,9500))
            press('KeyH')
            await new Promise(resolve=>setTimeout(resolve,150))
            press('KeyF')
          }
          do {
            await new Promise(resolve => setTimeout(resolve, Math.ceil(duration*1000 - (performance.now() - start))))
          } while (performance.now()-start < duration*1000)
          const end = performance.now()
          const intervals = [...times,end].map((t, i) => t - (i ? times[i-1] : start))
          const pauses = intervals.flatMap((duration,i)=>duration>=100 ?
            [{atMilliseconds:(i?times[i-1]:start)-start,duration}] : [])
          if (observer) longTasks.push(...observer.takeRecords())
          intervals.sort((a, b) => a - b)
          checkVisibility()
          const perSecond = samples => Array.from({ length: duration }, (_, i) =>
            samples.filter(t => t >= start + i * 1000 && t < start + (i + 1) * 1000).length)
          const seconds = perSecond(times)
          return {
            quality, renderer, pixels: [gl.drawingBufferWidth, gl.drawingBufferHeight], seconds,
            exercise, foreground, contextLost: gl.isContextLost(), minimumKmh,
            night: night ? {active,street,dipped,mainBeam:beam.textContent==='Kaukovalot',
              spotted:document.querySelector('#description').textContent.includes('Jalankulkija havaittu'),mirrorLinks} : undefined,
            exam: exam ? {active,stage,street,from:initial,to:progress()} : undefined,
            free: free ? {active,street,traffic:document.querySelector('#free-traffic-density').value,from:-initial,to:-progress()} : undefined,
            kamppi: kamppi ? {active,street,minimumTiles,from:-initial,to:-progress()} : undefined,
            metres: school || night ? null : progress() - initial, schoolLimits: school ? [initial,progress()] : undefined,
            frames: times.length, milliseconds: end - start,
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
          if (night) gl.linkProgram = link
        }
      }, {quality,duration})
      if (errors.length) throw Error(errors.join(' | '))
      results.push(result)
      if (typeof onMeasurement === 'function') onMeasurement(result)
    } finally { await context.close() }
  }
  if (typeof onMeasurement !== 'function' && results.some(r => r.exercise !== exercise || !(r.minimumKmh > 0) ||
    (night ? !r.night?.active || r.night.street !== 'Metsätie' || r.minimumKmh < 40 ||
      !r.night.dipped || !r.night.mainBeam || !r.night.spotted || r.night.mirrorLinks!==0 :
      exercise === 'koivula-school-zone' ? r.schoolLimits?.join() !== '40,30' : !(r.metres > 0)) ||
      !r.foreground || r.contextLost ||
      r.visibleMirrors !== 3 || r.mirrorUpdates.length !== 3 ||
      r.mirrorUpdates.some(n => n < (r.quality === 'standard' ? 50 : 25)) ||
      r.slowestSecond < 30 || r.fps < 30 || r.pixels[0] !== 1280 || r.pixels[1] !== 720))
    throw Error('Moving-drive budget failed: ' + JSON.stringify(results))
  return { browser: browser.version(), results }
}
