// Verify spoken directions and the final result for each roundabout exit.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:1280,height:800}})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
      window.spoken = 0
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (!this.loop) window.spoken++
        return start.apply(this,args)
      }
    })
    const runs = []
    for (const [route,id,ordinal,street] of [
      ['first','koivula-roundabout-first','ensimmäisestä','Lehmustie'],
      ['second','koivula-roundabout','toisesta','Puistotie'],
      ['third','koivula-roundabout-third','kolmannesta','Lehmustie'],
    ]) {
      const page = await context.newPage()
      const files = new Set()
      page.on('response', r => {
        const match = r.url().match(/roundabout-(first|second|third|leave)-[^/]+\.mp3$/)
        if (r.ok() && match) files.add(match[1])
      })
      await page.goto(root.url().split('?')[0]+'?debug=1')
      await page.locator('#developer-view').waitFor()
      await page.getByLabel('Valitse harjoitus').selectOption(id)
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(() => {document.getElementById('primary').click(); window.advanceFrame()})
      await page.waitForFunction(() => window.spoken === 1,null,{polling:25})
      if (!files.has(route)) throw Error('Missing spoken arrival for '+route)
      if (!(await page.locator('#description').innerText()).includes(ordinal)) throw Error('Missing '+ordinal)
      // Yield to the browser at the exit instruction so its audio can finish loading.
      const drive = async stage => page.evaluate(({route,stage}) => {
        const byId = id => document.getElementById(id)
        const key = (code,down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        if (!stage) {
          key('ArrowDown',true)
          for (let i=0;i<230;i++) window.advanceFrame()
          key('ArrowDown',false)
          key('ArrowUp',true)
        }
        let signalled = false
        for (let i=0;i<1100 && byId('review').hidden;i++) {
          const cue = byId('description').textContent
          if (!stage && (route === 'third' && cue.includes('Toinen liittymä ohitettu')
            || route === 'second' && cue.includes('Ensimmäinen liittymä ohitettu'))) return
          if (!signalled && (route === 'first' || stage)) {
            key('KeyX',true)
            key('KeyX',false)
            signalled = true
          }
          key('KeyA',cue.startsWith('Ohjaa vasemmalle'))
          key('KeyD',cue.startsWith('Ohjaa oikealle'))
          window.advanceFrame()
        }
      },{route,stage})
      await drive(0)
      if (route !== 'first') {
        await page.waitForFunction(() => window.spoken === 2,null,{polling:25})
        if (!files.has('leave')) throw Error('Missing spoken exit instruction for '+route)
        await drive(1)
      }
      await page.getByRole('heading',{name:'Turvallinen ajo kiertoliittymässä'}).waitFor()
      const feedback = await page.locator('#feedback-body').innerText()
      if (!feedback.includes(ordinal+' liittymästä') || !feedback.includes(street)) throw Error('Wrong result for '+route+': '+feedback)
      runs.push({route,feedback,spoken:[...files]})
      await page.close()
    }
    return runs
  } finally {await context.close()}
}
