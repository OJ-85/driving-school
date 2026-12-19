async root=>{
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceCycle=()=>{
        time+=1000/60+0.000001
        const work=pending; pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage()
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    await page.goto(root.url().split('?')[0]+'?debug=1')
    const sizeMap=()=>field('developer-map').evaluate(canvas=>{canvas.style.flex='0 0 300px'})
    await field('developer-view').waitFor()
    await sizeMap()
    await click('open-settings')
    await field('settings-language').selectOption('en')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('free-mode')
    await field('free-destination').selectOption('0')
    await field('free-traffic-density').selectOption('busy')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    async function drive(from,to){
      await page.evaluate(([from,to])=>{
        const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        for(let t=from;t<=to;t++) {
          key('ArrowUp',t<=1810 ? t>240 && t<1190 && (t<445 || t%100<18) : t<1938 || t%100<18)
          key('ArrowDown',t>=1190 && t<=1810)
          window.advanceCycle()
        }
      },[from,to])
    }
    await drive(1,2170)
    await field('developer-traffic').filter({hasText:'Keskuskadun pyöräilijä'}).waitFor()
    await drive(2171,2450)
    await field('feedback-title').filter({hasText:'Collision with the cyclist'}).waitFor()
    const picture=()=>field('developer-map').evaluate(canvas=>canvas.toDataURL())
    const live=await picture()
    await click('review')
    async function seek(){
      const event=field('rule-events').getByRole('button',{name:/Collision with the cyclist · Keskuskatu/})
      if (await event.count()!==1) throw Error('Expected one cyclist impact')
      const row=event.locator('..')
      if(!(await row.innerText()).includes('Sign B7 requires you to give way') ||
        !(await row.locator('a').innerText()).includes('section 8 and Annex 3.2, B7') ||
        await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Missing B7 explanation or review date')
      await event.evaluate(node=>node.click())
      await page.evaluate(()=>window.advanceCycle())
      const tick=Number(await field('timeline').inputValue())
      if(tick!==Number(await field('timeline').getAttribute('max')) || await picture()!==live) throw Error('Cyclist impact map changed at '+tick)
      return tick
    }
    const tick=await seek()
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await sizeMap()
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('timeline').waitFor()
    if(await seek()!==tick) throw Error('Cyclist impact time changed in history')
    return {tick,liveReplayAndHistoryMatch:true}
  } finally {await ctx.close()}
}
