// Pass each parked car at a different distance, then seek to all three frames from history.
async root=>{
  const context=await root.context().browser().newContext({viewport:{width:800,height:620},deviceScaleFactor:0.5})
  try {
    await context.addInitScript(()=>{
      let time=0, callbacks=[]
      window.requestAnimationFrame=fn=>callbacks.push(fn)
      window.advanceStreet=()=>{
        time+=1000/60+0.000001
        const next=callbacks
        callbacks=[]
        next.forEach(fn=>fn(time))
      }
    })
    const page=await context.newPage()
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    await page.goto(root.url())
    await field('startup').waitFor({state:'hidden'})
    await click('open-settings')
    await field('graphics-quality').selectOption('low')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await field('solo-mode').click()
    await field('exercise').selectOption('koivula-narrow-priority')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{
      const held=new Set()
      function key(code,down){
        if (held.has(code)===down) return
        if (down) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      }
      window.advanceStreet()
      const gl=document.querySelector('canvas').getContext('webgl2')
      for (let tick=0;tick<650 && document.getElementById('review').hidden;tick++) {
        key('ArrowUp',true)
        key('KeyA',tick<14 || tick>=435 && tick<440)
        key('KeyD',tick>=84 && tick<94 || tick>=340 && tick<358)
        window.advanceStreet()
        if(tick%24===23) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      if(gl.isContextLost()) throw Error('Street WebGL context lost')
      for (const code of held) key(code,false)
      if (document.getElementById('review').hidden) throw Error('Narrow-street drive did not finish')
    })
    async function checkParkedCars(width,height){
      await page.setViewportSize({width,height})
      await page.waitForFunction(()=>{
        window.advanceStreet()
        const svg=document.querySelector('#junction-paths svg'),box=svg.viewBox.baseVal
        return Math.abs(box.width/box.height-svg.clientWidth/svg.clientHeight)<.005
      },null,{polling:25})
      await field('jump').press('Enter')
      if(await field('timeline').inputValue()!=='192') throw Error('Expected the first tight pass before reviewing the earlier checks')
      for (const [car,tick,cm] of [[1,192,7],[2,246,31],[3,291,55]]) {
        const row=field('rule-events').locator('li').filter({hasText:'Sivuvara jäi pieneksi'}).filter({hasText:car+'. pysäköity auto'})
        if (!(await row.textContent()).includes(cm+' cm')) throw Error('Incorrect gap to parked car '+car)
        if (await row.locator('a,time').count()) throw Error('Exercise clearance shown as a legal threshold')
        await row.getByRole('button',{name:/Sivuvara jäi pieneksi/}).press('Enter')
        await page.evaluate(()=>window.advanceStreet())
        if (Number(await field('timeline').inputValue())!==tick) throw Error('Incorrect closest frame for parked car '+car)
        const shown=await field('shared-reading').textContent()
        if(!shown.includes(car+'. pysäköity auto · Väli '+cm+' cm')) throw Error(shown)
        const visible=await page.evaluate(({car,cm})=>{
          const el=id=>document.getElementById(id)
          const rect=id=>el(id).getBoundingClientRect()
          const badge=rect('narrow-parked-badge'),body=rect('narrow-parked-body'),road=rect('viewport')
          const phase=rect('junction-phase')
          return el('narrow-parked-number').textContent===String(car) &&
            el('narrow-parked-distance').textContent===cm+' cm' && el('narrow-parked-gap').getTotalLength()>0 &&
            badge.right<=road.right && badge.bottom<rect('meeting-player').top &&
            Math.abs(badge.top+badge.bottom-body.top-body.bottom)<1 &&
            document.activeElement===el('junction-phase') &&
            [phase.top+1,phase.bottom-1].every(y=>document.elementFromPoint(phase.left+1,y)===el('junction-phase'))
        },{car,cm})
        if(!visible) throw Error('Check the map label and explanation for parked car '+car+' at '+width+'×'+height)
      }
    }
    await click('review')
    await checkParkedCars(1024,600)
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('replay-tools').waitFor()
    await checkParkedCars(360,740)
    await checkParkedCars(320,520)
    return {parkedClearanceCm:[7,31,55],closestTicks:[192,246,291],savedReplay:true}
  } finally {await context.close()}
}
