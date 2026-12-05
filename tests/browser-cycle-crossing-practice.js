async root=>{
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
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('ajovuoro')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result,tx=db.transaction('theory-reviews','readwrite')
        tx.objectStore('theory-reviews').put({id:'pyora-jatkeen-merkki',step:0,dueDay:0})
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>reject(tx.error)
      }
    }))
    await click('open-theory')
    for(let i=0;i<3;i++){
      await field('theory-form').waitFor()
      if((await field('theory-question').innerText()).includes('Sign B7')) break
      if(i===2) throw Error('B7 review question missing')
      await field('theory-answers').locator('input').first().evaluate(node=>node.click())
      await click('theory-submit')
      await click('theory-next')
    }
    await page.getByLabel('I give way only if I am turning.').evaluate(node=>node.click())
    await click('theory-submit')
    await field('theory-drive-goal').filter({hasText:'Let the cyclist cross Keskuskatu'}).waitFor()
    await click('theory-drive')
    await field('title').filter({hasText:'Cycle crossing on Keskuskatu'}).waitFor()
    if(await field('exercise').inputValue()!=='koivula-cycle-crossing') throw Error('Wrong drive selected')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await field('description').filter({hasText:'Let the cyclist cross Keskuskatu'}).waitFor()
    await page.evaluate(()=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true}))
      for(let i=0;i<320;i++) window.advancePractice()
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
    })
    await field('feedback-title').filter({hasText:'You passed the cycle crossing'}).waitFor()
    await click('review')
    async function seek(){
      const event=field('rule-events').getByRole('button',{name:/The cyclist had to brake · Keskuskatu/})
      await event.evaluate(node=>node.click())
      await page.evaluate(()=>window.advancePractice())
      const tick=Number(await field('timeline').inputValue())
      if(tick<=0 || tick>=Number(await field('timeline').getAttribute('max'))) throw Error('Missing event time')
      return tick
    }
    const tick=await seek()
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    if(await seek()!==tick) throw Error('Event time changed in history')
    return {tick,theoryPracticeAndHistory:true}
  } finally {await ctx.close()}
}
