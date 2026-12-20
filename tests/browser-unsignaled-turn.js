async root => {
  const context = await root.context().browser().newContext()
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
    const page = await context.newPage()
    for (const cautious of [true,false]) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-unsignaled-turn')
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      const result = await page.evaluate(cautious => {
        const get = id => document.getElementById(id), held = new Set()
        function hold(code,on) {
          if (held.has(code) === on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        let sawTurn = false
        get('primary').click()
        for (let t=0;t<1500 && get('review').hidden;t++) {
          const cue = get('description').textContent
          const turning = cue.includes('kääntyy ajolinjasi yli')
          sawTurn ||= turning
          hold('ArrowDown',cautious && turning)
          hold('ArrowLeft',t<8)
          hold('ArrowRight',t>=8 && t<16)
          hold('ArrowUp',Number(get('speed').textContent)<28 && (!cautious || t < 75 || (sawTurn && !turning)))
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        return {sawTurn,finished:!get('review').hidden,title:get('feedback-title').textContent,tip:get('feedback-tip').textContent}
      },cautious)
      if (!result.sawTurn || !result.finished || !result.tip.includes('Vasemmalle kääntyvän')) throw Error(JSON.stringify(result))
      if (cautious !== (result.title === 'Risteyksen ylitys onnistui')) throw Error(result.title)
      await page.locator('#review').evaluate(node => node.click())
      const select = page.locator('#observations')
      const turn = await select.locator('option').filter({hasText:'Vastaantulija aloitti käännöksen'}).getAttribute('value')
      await select.selectOption(turn)
      if (await page.locator('#timeline').inputValue() !== turn) throw Error('Replay missed turn')
      if(!cautious) await page.setViewportSize({width:320,height:680})
      await page.locator('#junction-guide [data-moment="turn-start"]').evaluate(b=>b.click())
      await page.waitForFunction(()=>{
        window.advanceFrame()
        const svg=document.querySelector('#junction-paths svg'),box=svg.viewBox.baseVal
        return svg.clientWidth>0 && Math.abs(box.width/box.height-svg.clientWidth/svg.clientHeight)<.005
      },null,{polling:25})
      const jump=key=>page.evaluate(key=>{
        const get=id=>document.getElementById(id)
        const button=document.querySelector('#junction-guide [data-moment="'+key+'"]')
        button.click()
        window.advanceFrame()
        const phase=get('junction-phase'),box=phase.getBoundingClientRect()
        if(document.activeElement!==phase || ![box.top+1,box.bottom-1].every(y=>document.elementFromPoint(box.left+box.width/2,y)===phase)) throw Error('Hidden explanation '+key)
        if(button.getAttribute('aria-current')!=='time' || get('junction-paths').hidden || get('turner-routes').getAttribute('display')!=='inline') throw Error('Missing turn overlay '+key)
        const body=get('turner-body').getBoundingClientRect(),map=get('junction-paths').getBoundingClientRect()
        const covered=[get('junction-caption'),document.querySelector('.location')].some(node=>{
          const label=node.getBoundingClientRect()
          return body.left<label.right && body.right>label.left && body.top<label.bottom && body.bottom>label.top
        })
        if(covered || body.top<map.top || body.bottom>map.bottom || body.width<8) throw Error('Turning car too small or obscured at '+key+' '+JSON.stringify(body))
        const attr=(id,name='d')=>get(id).getAttribute(name)
        return {tick:Number(get('timeline').value),phase:phase.textContent,reading:get('shared-reading').textContent,
          past:attr('turner-past'),future:attr('turner-future'),body:attr('turner-body','transform'),
          stroke:attr('turner-body','stroke'),gap:attr('turner-gap'),brake:attr('junction-brake')}
      },key)
      const start=await jump('turn-start')
      if(root.url().includes('turnShots')) await page.screenshot({path:'output/turn-start-'+cautious+'.png'})
      if(start.tick!==Number(turn) || !start.past || !start.future || !start.phase.includes('suuntamerkki') || !start.body.includes('rotate(')) throw Error(JSON.stringify(start))
      if (cautious) {
        const brake = await select.locator('option').filter({hasText:'Ensimmäinen jarrutus'}).getAttribute('value')
        if (Number(brake) <= Number(turn)) throw Error('Brake marker before turn')
        const pedal=await jump('turn-brake'),nearest=await jump('turn-closest'),clear=await jump('turn-clear')
        if(pedal.tick!==Number(brake) || !pedal.brake || !pedal.reading.includes('jarrun painamiseen')) throw Error(JSON.stringify(pedal))
        if(!nearest.gap || !nearest.reading.includes('Vastaantulija') || clear.tick<=pedal.tick || !clear.body.includes('rotate(90)')) throw Error(JSON.stringify({nearest,clear}))
      } else {
        await page.getByRole('button',{name:/Osuma kääntyvään autoon/}).first().evaluate(node => node.click())
        if (Number(await page.locator('#timeline').inputValue()) <= Number(turn)) throw Error('Collision marker before turn')
        const impact=await jump('turn-impact')
        if(impact.future || impact.stroke!=='#ff755a' || !impact.reading.includes('0 cm') || !impact.reading.includes('ei painettu')) throw Error(JSON.stringify(impact))
      }
    }
    return {safeCrossing:true,collision:true,replayMarkers:true}
  } finally { await context.close() }
}
