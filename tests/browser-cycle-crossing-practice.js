async root=>{
  const signed={id:'koivula-cycle-crossing',question:'pyora-jatkeen-merkki',prompt:'Sign B7',wrong:'I give way only if I am turning.',
    goal:'Let the cyclist cross Keskuskatu',title:'Cycle crossing on Keskuskatu',result:'You passed the cycle crossing',event:/The cyclist had to brake · Keskuskatu/}
  const unsigned={id:'koivula-unsigned-cycle-path',question:'pyora-suoraan-ilman-merkkia',prompt:'going straight on an ordinary street',wrong:'Always the motorist where a cycle path meets a carriageway.',
    goal:'Check how the cyclist approaching from the left',title:'From a cycle path onto the road',result:'Collision with the cyclist',event:/Collision with the cyclist · Keskuskatu/}
  const closePass={...unsigned,release:269,result:'You passed the cycle path',event:/Near miss with the cyclist · Keskuskatu/}
  const results=[]
  for(const exercise of [signed,unsigned,closePass]) results.push(await drive(exercise))
  return results

  async function drive(exercise) {
    const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
    try {
      await ctx.addInitScript(()=>{
        let time=0,pending=[]
        window.requestAnimationFrame=fn=>pending.push(fn)
        window.advancePractice=(ticks=1)=>{
          time+=ticks*1000/60+0.000001
          const work=pending
          pending=[]
          work.forEach(fn=>fn(time))
        }
      })
      const page=await ctx.newPage()
      const field=id=>page.locator('#'+id)
      const click=id=>field(id).evaluate(node=>node.click())
      await page.goto(root.url())
      await field('startup').waitFor({state:'hidden'})
      await click('open-settings')
      await field('settings-language').selectOption('en')
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await page.evaluate(question=>new Promise((resolve,reject)=>{
        const open=indexedDB.open('ajovuoro')
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result,tx=db.transaction('theory-reviews','readwrite')
          tx.objectStore('theory-reviews').put({id:question,step:0,dueDay:0})
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>reject(tx.error)
        }
      }),exercise.question)
      await click('open-theory')
      for(let i=0;i<3;i++){
        await field('theory-form').waitFor()
        if((await field('theory-question').innerText()).includes(exercise.prompt)) break
        if(i===2) throw Error(exercise.question+' missing')
        await field('theory-answers').locator('input').first().evaluate(node=>node.click())
        await click('theory-submit')
        await click('theory-next')
      }
      await page.getByLabel(exercise.wrong).evaluate(node=>node.click())
      await click('theory-submit')
      await field('theory-drive-goal').filter({hasText:exercise.goal}).waitFor()
      await click('theory-drive')
      await field('title').filter({hasText:exercise.title}).waitFor()
      if(await field('exercise').inputValue()!==exercise.id) throw Error('Wrong drive selected')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await field('description').filter({hasText:exercise.goal}).waitFor()
      await page.evaluate(release=>{
        const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        const gl=document.querySelector('canvas').getContext('webgl2')
        // The first animation callback sets the clock without stepping the car.
        window.advancePractice()
        // Stop each batch exactly at the next control change.
        const changes=[1,15,45,46,100,115,120,release,600].filter(Boolean).sort((a,b)=>a-b)
        for(let t=0,frame=0;t<600 && document.getElementById('review').hidden;frame++){
          const brake=release && t>=120 && t<release
          key('ArrowLeft',t===45)
          key('ArrowDown',brake)
          key('ArrowUp',!brake && (!release || t>=release || t%100<15))
          const n=Math.min(8,changes.find(at=>at>t)-t)
          window.advancePractice(n)
          t+=n
          if(frame%24===23) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        key('ArrowUp',false)
        key('ArrowDown',false)
      },exercise===signed ? 0 : exercise.release ?? 230)
      await field('feedback-title').filter({hasText:exercise.result}).waitFor()
      if(exercise===unsigned) await field('feedback-tip').filter({hasText:'must give way to traffic on the road'}).waitFor()
      await click('review')
      let evidence
      async function jump(key) {
        const button=field('junction-guide').locator('button[data-moment^="'+key+'"]')
        if(await button.count()!==1) throw Error(key+' missing in '+await field('junction-guide').textContent())
        await button.evaluate(node=>{node.click();window.advancePractice()})
        if(await button.getAttribute('aria-current')!=='time') throw Error('Wrong marker '+key)
        return Number(await field('timeline').inputValue())
      }
      const path=id=>field(id).getAttribute('d')
      const fault=exercise===signed?'cycleYield':exercise===unsigned?'cycleContact':'cycleNearMiss'
      async function guide(language) {
        if(await field('junction-guide').getAttribute('lang')!==language) throw Error('Wrong guide language')
        const look=await jump('look')
        if(look!==46) throw Error('Wrong look time '+look)
        if(!await path('cycle-path-look') || !await path('cycle-path-car') || !await path('cycle-path-rider'))
          throw Error('Missing look direction or road users')
        if(exercise!==signed) {
          const brake=await jump('brake-')
          if(!await path('cycle-path-brake') || await path('cycle-path-look')) throw Error('Brake or gaze overlay')
          const stopped=await jump('stopped-'),wait=await jump('wait'),commit=await jump('commit')
          if(brake!==121 || wait!==191 || commit!==226) throw Error('Unexpected crossing times '+[brake,wait,commit])
          if(!(look<brake && brake<stopped && stopped<wait && wait<commit)) throw Error('Wrong approach order')
          if(!/1 s/.test(await field('shared-reading').textContent())) throw Error('Missing stationary duration')
          const restart=await jump('restart-')
          if(restart<=commit) throw Error('Wrong restart instant')
        }
        const entry=await jump('entry')
        if(!await path('trace-traffic-past')) throw Error('Missing bicycle movement')
        if(process.env.CYCLE_SCREENSHOTS) {
          await page.locator('canvas').first().scrollIntoViewIfNeeded()
          await page.screenshot({path:'output/cycle-road-'+fault+'-'+language+'.png'})
          await field('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
          await page.screenshot({path:'output/cycle-guide-'+fault+'-'+language+'.png'})
        }
        const tick=await jump(fault+'-')
        if(tick!==(exercise===signed?154:exercise===unsigned?393:430)) throw Error('Unexpected event time '+tick)
        if(tick<=entry) throw Error('Event before bicycle entered the road')
        if(exercise===unsigned && (await path('trace-traffic-future') || await path('trace-player-future')))
          throw Error('Paths continued beyond collision')
        if(!await field('observations').locator('option[value="'+entry+'"]').count()) throw Error('Missing road entry in observations')
        await field('observations').selectOption(String(entry))
        if(Number(await field('timeline').inputValue())!==entry) throw Error('Observation disagrees with guide')
        await click('camera')
        await jump(fault+'-')
        return tick
      }
      async function checkSource(list) {
        const row=field(list).locator('li').filter({hasText:exercise.event})
        await row.waitFor({state:'attached'})
        if(exercise===closePass) {
          if(await row.locator('time, a').count()) throw Error('Exercise clearance presented as law')
          return
        }
        const priority=exercise===signed?'Sign B7 requires you to give way':'the cyclist entering from the cycle path must give way'
        const section=exercise===signed?'section 8 and Annex 3.2, B7':'section 4 and section 24, subsection 4'
        if(!(await row.innerText()).includes(priority) || !(await row.locator('a').innerText()).includes(section) ||
          await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Missing crossing priority or source in '+list)
      }
      async function seek(){
        await checkSource('rule-events')
        const event=field('rule-events').getByRole('button',{name:exercise.event})
        if(exercise===closePass) {
          const description=await event.locator('..').locator('p').innerText()
          if(!/Clearance was 17 cm at 18 km\/h/.test(description) || !description.includes('Cyclist clearance criterion for this exercise'))
            throw Error('Missing clearance feedback in English: '+description)
          if(evidence && description!==evidence) throw Error('Saved clearance feedback changed')
          evidence=description
        }
        await event.evaluate(node=>node.click())
        await page.evaluate(()=>window.advancePractice())
        const tick=Number(await field('timeline').inputValue())
        if(tick<=0 || tick>Number(await field('timeline').getAttribute('max'))) throw Error('Missing event time')
        return tick
      }
      const tick=await seek()
      if(await guide('en')!==tick) throw Error('Timeline disagrees with feedback')
      async function replaySavedDrive(language='en') {
        await click('open-history')
        await field('history-replay').waitFor()
        if(language==='en') await checkSource('saved-events')
        await click('history-replay')
        // The previous replay remains in the DOM while IndexedDB loads the drive.
        await field('history').waitFor({state:'hidden'})
        await field('timeline').waitFor()
      }
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
      await page.reload()
      await field('startup').waitFor({state:'hidden'})
      await replaySavedDrive()
      if(await seek()!==tick) throw Error('Event time changed in history')
      await click('primary')
      await page.locator('#history form[method="dialog"] button').first().evaluate(node=>node.click())
      await click('open-settings')
      const language=exercise===unsigned?'fi':'sv'
      await field('settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await replaySavedDrive(language)
      if(await guide(language)!==tick) throw Error('Saved guide timing changed')
      return {scenario:exercise.id,tick,evidence,theoryPracticeAndHistory:true}
    } finally {await ctx.close()}
  }
}
