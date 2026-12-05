async root=>{
  const signed={id:'koivula-cycle-crossing',question:'pyora-jatkeen-merkki',prompt:'Sign B7',wrong:'I give way only if I am turning.',
    goal:'Let the cyclist cross Keskuskatu',title:'Cycle crossing on Keskuskatu',result:'You passed the cycle crossing',event:/The cyclist had to brake · Keskuskatu/}
  const unsigned={id:'koivula-unsigned-cycle-path',question:'pyora-suoraan-ilman-merkkia',prompt:'going straight on an ordinary street',wrong:'Always the motorist where a cycle path meets a carriageway.',
    goal:'Check how the cyclist approaching from the left',title:'From a cycle path onto the road',result:'Collision with the cyclist',event:/Collision with the cyclist · Keskuskatu/}
  const results=[]
  for(const exercise of [signed,unsigned]) results.push(await drive(exercise))
  return results

  async function drive(exercise) {
    const ctx=await root.context().browser().newContext()
    try {
      await ctx.addInitScript(()=>{
        let time=0,pending=[]
        window.requestAnimationFrame=fn=>pending.push(fn)
        window.advancePractice=()=>{
          time+=1000/60+0.000001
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
      await page.evaluate(isUnsigned=>{
        const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        for(let t=0;t<480;t++){
          const brake=isUnsigned && t>=120 && t<230
          key('ArrowDown',brake)
          key('ArrowUp',!brake && (!isUnsigned || t>=230 || t%100<15))
          window.advancePractice()
        }
        key('ArrowUp',false)
        key('ArrowDown',false)
      },exercise===unsigned)
      await field('feedback-title').filter({hasText:exercise.result}).waitFor()
      if(exercise===unsigned) await field('feedback-tip').filter({hasText:'must give way to traffic on the road'}).waitFor()
      await click('review')
      async function seek(){
        const event=field('rule-events').getByRole('button',{name:exercise.event})
        await event.evaluate(node=>node.click())
        await page.evaluate(()=>window.advancePractice())
        const tick=Number(await field('timeline').inputValue())
        if(tick<=0 || tick>Number(await field('timeline').getAttribute('max'))) throw Error('Missing event time')
        return tick
      }
      const tick=await seek()
      await page.reload()
      await field('startup').waitFor({state:'hidden'})
      await click('open-history')
      await field('history-replay').waitFor()
      await click('history-replay')
      if(await seek()!==tick) throw Error('Event time changed in history')
      return {scenario:exercise.id,tick,theoryPracticeAndHistory:true}
    } finally {await ctx.close()}
  }
}
