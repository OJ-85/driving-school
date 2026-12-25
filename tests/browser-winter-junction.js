// Look left from behind the bank, then compare otherwise identical drives with and without a second check.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:800,height:600}})
  try {
    await context.addInitScript(() => {
      // Software WebGL queues every rendered frame. Drain it now and then so the
      // accelerated clock never leaves a whole drive of GPU work in front of a reload.
      // The checks read texts and replay ticks, so the software renderer draws only every tenth frame.
      let drawn = true
      const contexts = [], getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (...args) {
        const context = getContext.apply(this, args)
        if (context && /^webgl/.test(args[0]) && !contexts.includes(context)) {
          contexts.push(context)
          for (const draw of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
            const original = context[draw]
            context[draw] = function (...values) { if (drawn) original.apply(this, values) }
          }
        }
        return context
      }
      let rendered = 0
      const drain = () => {
        drawn = ++rendered % 10 === 0
        if (rendered % 25) return
        for (const gl of contexts) if (!gl.isContextLost()) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      }
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks * (1000 / 60 + 0.000001)
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
        drain()
      }
    })
    const page = await context.newPage()
    const ready = () => page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await page.goto(root.url())
    await ready()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-snowbank-yield')
    if (!(await page.locator('#conditions').innerText()).includes('luminen')) throw Error('Wrong conditions')
    const click = id => page.locator('#'+id).evaluate(button => button.click())
    async function drive(again,right=true,rush=false) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      return page.evaluate(({again,right,rush}) => {
        const get = id => document.getElementById(id)
        const keys = new Set()
        function hold(code, down) {
          if (keys.has(code) === down) return
          if (down) keys.add(code)
          else keys.delete(code)
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        const cues = []
        for (let t = 0; t < 1300 && get('review').hidden; t+=2) {
          hold('ArrowLeft', t < 20 || again && t >= 540 && t < 560)
          hold('ArrowRight', right && t >= 500 && t < 520)
          hold('ArrowDown', t >= 350 && t < 840)
          hold('ArrowUp', t >= 840 && (rush || t < 1040))
          window.advanceFrame(2)
          if (t === 18 || t === 538) cues.push(get('description').textContent)
        }
        for (const code of keys) hold(code,false)
        return cues
      },{again,right,rush})
    }
    const text = id => page.locator('#'+id).textContent()
    await drive(true,true,true)
    if (!(await text('feedback-title')).includes('Nopeusrajoitus ylittyi')) throw Error('Expected speeding penalty')
    const [blocked, clear] = await drive(true)
    if (!blocked.includes('peittää') || !clear.includes('näkee')) throw Error([blocked,clear].join(' / '))
    if (!(await page.locator('#feedback-body').innerText()).includes('lumivallin ohi')) throw Error('Clean junction feedback missing')
    const leftMiss = 'Vasen sivukatu jäi tarkistamatta kohdasta, josta näki lumivallin ohi.'
    const rightMiss = 'Oikea sivukatu jäi tarkistamatta ennen risteykseen ajoa.'
    async function seek(expected) {
      await page.locator('#rule-event-0').evaluate(button => {button.click(); window.advanceFrame()})
      const phase = await text('junction-phase')
      if (phase !== expected || !(await text('rule-events')).includes(expected)) throw Error('Wrong replay guidance: '+phase)
    }
    for (const [left,right,expected] of [[true,false,rightMiss],[false,false,leftMiss+' '+rightMiss],[false,true,leftMiss]]) {
      await drive(left,right)
      const summary = await text('feedback-body')
      if (summary !== expected) throw Error('Wrong side feedback: '+summary)
      await click('review')
      await seek(expected)
      if (!right) await click('primary')
    }
    const tick = await page.locator('#timeline').inputValue()
    if (tick !== '936') throw Error('Wrong missed-scan frame: '+tick)
    await click('primary')
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    await seek(leftMiss)
    const savedTick = await page.locator('#timeline').inputValue()
    if (savedTick !== tick) throw Error('Saved winter replay changed: ' + savedTick)
    return {blocked,clear,tick}
  } finally {await context.close()}
}
