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
      await page.locator('#developer-toggle').evaluate(b=>b.click())
      await page.locator('#review').evaluate(b => {b.click();window.advanceFrame()})
      if (mode==='clean') {
        if (drive !== 'Kaksi risteystä ylitetty turvallisesti') throw Error(drive)
      } else {
        const events = mode==='continue' ? [/Oikealta tuleva joutui jarruttamaan etuajo-oikeuden päätyttyä/] :
          mode==='miss-both' ? [/Sivukatujen tarkistus.*Lehmustie/,/Sivukatujen tarkistus.*Pajukatu/] : [/Sivukatujen tarkistus.*Pajukatu/]
        for(const name of events) {
          await page.getByRole('button',{name}).evaluate(b => b.click())
          const at = Number(await page.locator('#timeline').inputValue())
          if (at <= (tick ?? 0)) throw Error('Wrong replay event order for '+mode)
          tick = at
        }
      }
      if(mode==='miss-second') await page.setViewportSize({width:320,height:680})
      await page.waitForFunction(()=>{
        window.advanceFrame()
        const svg=document.querySelector('#junction-paths svg'),box=svg.viewBox.baseVal
        return svg.clientWidth>0 && Math.abs(box.width/box.height-svg.clientWidth/svg.clientHeight)<.005
      },null,{polling:25})
      const replay=await page.evaluate(({mode,tick})=>{
        const el=id=>document.getElementById(id)
        const jump=key=>{
          const button=el('junction-guide').querySelector('[data-moment="'+key+'"]')
          button.click()
          window.advanceFrame()
          if(button.getAttribute('aria-current')!=='time' || el('junction-paths').hidden) throw Error(key+' not shown')
          const phase=el('junction-phase'),box=phase.getBoundingClientRect()
          if(document.activeElement!==phase || ![box.top+1,box.bottom-1].every(y=>document.elementFromPoint(box.left+box.width/2,y)===phase)) throw Error('Hidden explanation '+key)
          return Number(el('timeline').value)
        }
        const sign=()=>{
          const image=el('junction-priority-sign').querySelector('image')
          const box=image.getBoundingClientRect(),map=el('junction-paths').getBoundingClientRect()
          if(box.width<28 || box.top<map.top || box.bottom>map.bottom || box.right>map.right) throw Error('Sign outside replay map '+JSON.stringify(box))
          return image.getAttribute('href')
        }
        const edge=el('junction-entry-edge')
        const a=jump('sign-B1')
        const firstSign=sign()
        if(!el('junction-phase').textContent.includes('B1') || !el('junction-caption').textContent.includes('Lehmustie')) throw Error('B1')
        const first=jump('entry-B1')
        if(!edge.getAttribute('d').includes(' 4.1 ') || edge.getAttribute('stroke')!==(mode==='miss-both'?'#ff755a':'#65f4b1')) throw Error('First entry')
        const b=jump('sign-B2')
        if(!firstSign || !sign() || sign()===firstSign) throw Error('Missing change of priority on map')
        if(!el('junction-phase').textContent.includes('B2') || !el('junction-caption').textContent.includes('Pajukatu')) throw Error('B2')
        if(!el('shared-reading').textContent.includes('Risteykseen')) throw Error('Wrong second distance')
        const second=jump('entry-B2')
        const missed=mode.startsWith('miss')
        if(!edge.getAttribute('d').includes(' -47.9 ') || edge.getAttribute('stroke')!==(missed?'#ff755a':'#65f4b1')) throw Error('Second entry')
        if(missed && (second!==tick || !el('junction-phase').textContent.includes('kumpaakaan'))) throw Error('Missing second checks')
        if(!missed && (jump('right-B2')<=first || !el('junction-gaze').getAttribute('d'))) throw Error('Wrong gaze')
        if(mode==='continue' && (jump('braking-1')!==tick || !el('junction-phase').textContent.includes('jarruttamaan'))) throw Error('Wrong braking event')
        if(!(a<first && first<b && b<second)) throw Error('Wrong order')
        if(document.documentElement.scrollWidth>innerWidth+1) throw Error('Replay overflow')
        return {first,second}
      },{mode,tick})
      if(mode==='miss-both') {
        await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
        for(const [language,missing] of [['sv','någondera'],['en','either']]) {
          await page.goto(root.url().split('?')[0])
          await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
          const click=id=>page.locator('#'+id).evaluate(node=>node.click())
          await click('open-settings')
          await page.locator('#settings-language').selectOption(language)
          await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
          await click('open-history')
          const event=page.locator('#saved-events button').filter({hasText:'Pajukatu'})
          await event.waitFor()
          await event.evaluate(node=>node.click())
          await page.locator('#replay-tools').waitFor()
          await page.waitForFunction(()=>document.activeElement===document.getElementById('junction-phase'),null,{polling:25,timeout:4000})
          const phase=await page.locator('#junction-phase').textContent()
          if(!phase.includes(missing) || Number(await page.locator('#timeline').inputValue())!==tick) throw Error(language+' replay '+phase)
        }
      }
      results.push({mode,drive,tick,replay})
      await page.close()
    }
    return results
  } finally {await context.close()}
}
