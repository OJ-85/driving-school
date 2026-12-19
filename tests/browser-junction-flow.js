// Compare traffic in the picker, drive into a newly spawned car's path, then reopen that instant from IndexedDB.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:1024,height:600},deviceScaleFactor:0.5})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks*1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    await page.goto(root.url().split('?')[0]+'?debug=1&seed=fixed')
    const density = page.locator('#traffic-density')
    const exercise = page.locator('#exercise')
    const map = page.locator('#developer-extent')
    await page.locator('#startup').waitFor({state:'hidden'})
    await page.locator('#solo-mode').evaluate(node=>node.click())
    await map.selectOption('network')
    await exercise.selectOption('koivula-empty')
    if (await density.isVisible()) throw Error('Density shown in the empty observation exercise')
    await exercise.selectOption('koivula-yield')
    const counts = []
    for (const setting of ['','quiet','busy']) {
      await density.selectOption(setting)
      counts.push(await page.evaluate(() => {
        window.advanceFrame()
        return document.getElementById('developer-traffic').textContent.split('\n').length
      }))
    }
    if (counts.join(',') !== '4,2,6') throw Error('Incorrect starting traffic '+counts)
    await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
    const live = await page.evaluate(() => {
      const byId = id => document.getElementById(id)
      const key = (code,down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      byId('primary').click(); window.advanceFrame()
      key('ArrowDown',true)
      // Keep batches below the simulation's catch-up limit. Sample each frame near the incident.
      for (let i=0;i<1550;i+=5) window.advanceFrame(5)
      key('ArrowDown',false); key('ArrowUp',true)
      let traffic
      for (let i=0;i<25;i++) window.advanceFrame(8)
      for (let i=200;i<550 && byId('review').hidden;i++) {
        window.advanceFrame()
        if (!traffic && byId('developer-events').textContent.includes('auto 13')) traffic = byId('developer-traffic').textContent
      }
      if (!traffic || byId('review').hidden || !byId('description').textContent.includes('vilkas')) throw Error('Missing live incident')
      key('ArrowUp',false)
      return traffic
    })
    const by=id=>page.locator('#'+id)
    const click=id=>by(id).evaluate(node=>{node.click();window.advanceFrame()})
    const draw=()=>page.evaluate(()=>window.advanceFrame())
    async function checkFrame(key,tick,gap) {
      const row=page.locator('#junction-guide button[data-moment="'+key+'"]')
      if(Number(await by('timeline').inputValue())!==tick || await row.getAttribute('aria-current')!=='time' ||
        !(await row.textContent()).includes('auto 13')) throw Error('Wrong time or car at '+key)
      const phase=await by('junction-phase').evaluate(node=>{
        const bounds=node.getBoundingClientRect(),x=bounds.left+bounds.width/2
        const road=document.getElementById('viewport').getBoundingClientRect()
        return document.activeElement===node && road.top>=-1 && road.bottom<=innerHeight+1 &&
          [bounds.top+1,bounds.bottom-1].every(y=>document.elementFromPoint(x,y)===node) && /auto(on)? 13/.test(node.textContent)
      })
      if(!phase) throw Error('Expected the explanation for car 13 in view at '+key)
      const reading=(await by('shared-reading').textContent()).split('\n')
      if(!reading[1].startsWith('Auto 13 oikealta · Väli '+gap+' ·')) throw Error('Wrong gap '+reading)
      for(const [side,number,color] of [['left','14','#8ee8ff'],['right','13','#ffcb61']]) {
        const marker=by('junction-'+side+'-car')
        const text=marker.locator('text')
        if(await marker.getAttribute('stroke')!==color || await text.textContent()!==number ||
          !await text.evaluate(node=>{
            const box=node.getBoundingClientRect(),map=document.getElementById('viewport').getBoundingClientRect()
            return box.width>0 && box.top>=map.top && box.bottom<=map.bottom && box.left>=map.left && box.right<=map.right &&
              [...document.querySelectorAll('.location,#junction-caption')].every(item=>{
                const b=item.getBoundingClientRect()
                return box.left>=b.right || box.right<=b.left || box.top>=b.bottom || box.bottom<=b.top
              })
          })) throw Error('Missing or hidden '+side+' car '+number)
      }
    }
    await click('developer-toggle')
    await click('review')
    await click('jump')
    await checkFrame('braking',1880,'21 cm')
    await by('rule-events').locator('button').filter({hasText:/Törmäys.*auto 13/}).press('Enter')
    await draw()
    await checkFrame('collision',1882,'0 cm')
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.setViewportSize({width:320,height:520})
    await page.reload()
    await map.selectOption('network')
    await click('open-history')
    const event = page.locator('#saved-events button').filter({hasText:/joutui jarruttamaan.*auto 13/})
    await event.waitFor()
    await event.evaluate(b => b.click())
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    const replay = await page.evaluate(() => {
      window.advanceFrame()
      return {tick:Number(document.getElementById('timeline').value),cars:document.getElementById('developer-traffic').textContent,
        description:document.getElementById('description').textContent}
    })
    if (replay.cars !== live || !replay.description.includes('vilkas') || !replay.tick) throw Error('Saved frame differs: '+JSON.stringify({live,replay}))
    if(!await by('junction-phase').evaluate(node=>document.activeElement===node)) throw Error('Saved event lost focus')
    await click('developer-toggle')
    await page.locator('#junction-guide [data-moment="braking"]').press('Enter')
    await draw()
    await checkFrame('braking',1880,'21 cm')
    await page.locator('#junction-guide [data-moment="collision"]').press('Enter')
    await draw()
    await checkFrame('collision',1882,'0 cm')
    return {initial:counts,replayed:replay.tick,actor:13}
  } finally {await context.close()}
}
