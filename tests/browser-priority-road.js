// Change only the second approach decision or the checks at the two side streets.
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
    })
    const results = []
    for (const mode of ['clean','continue','miss-second','miss-both']) {
      const page = await context.newPage()
      await page.goto(root.url().split('?')[0]+'?debug=1')
      await page.locator('#developer-view').waitFor()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-priority-road')
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      const drive = await page.evaluate(mode => {
        const el = id => document.getElementById(id)
        const key = (code,down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        el('primary').click()
        window.advanceFrame()
        let beganWait, sawB1 = false, sawB2 = false, sideYielded = false
        for (let t=0;t<1600 && el('review').hidden;t++) {
          const cue = el('description').textContent
          sawB1 ||= cue.startsWith('B1:')
          sawB2 ||= cue.startsWith('B2:')
          if (sawB2 && beganWait === undefined) beganWait = t
          const wait = mode!=='continue' && beganWait !== undefined && t-beganWait < 300
          const at = beganWait===undefined ? t : t-beganWait
          const scan = mode!=='miss-both' && (mode!=='miss-second' || !sawB2)
          key('ArrowLeft', scan && at < 8); key('ArrowRight', scan && at >= 8 && at < 16)
          key('ArrowDown',wait)
          key('ArrowUp',!wait && Number(el('speed').textContent)<29)
          window.advanceFrame()
          sideYielded ||= el('developer-traffic').textContent.includes('Väistää etuajo-oikeutettua tietä')
        }
        if (el('review').hidden || !sawB1 || !sawB2 || !sideYielded) throw Error('Missing crossing or sign behaviour')
        return el('feedback-title').textContent
      },mode)
      let tick
      if (mode==='clean') {
        if (drive !== 'Kaksi risteystä ylitetty turvallisesti') throw Error(drive)
      } else {
        await page.locator('#review').evaluate(b => b.click())
        const events = mode==='continue' ? [/Oikealta tuleva joutui jarruttamaan etuajo-oikeuden päätyttyä/] :
          mode==='miss-both' ? [/Sivukatujen tarkistus.*Lehmustie/,/Sivukatujen tarkistus.*Pajukatu/] : [/Sivukatujen tarkistus.*Pajukatu/]
        for(const name of events) {
          await page.getByRole('button',{name}).evaluate(b => b.click())
          const at = Number(await page.locator('#timeline').inputValue())
          if (at <= (tick ?? 0)) throw Error('Wrong replay event order for '+mode)
          tick = at
        }
      }
      results.push({mode,drive,tick})
      await page.close()
    }
    return results
  } finally {await context.close()}
}
