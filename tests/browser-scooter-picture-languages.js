// Verify the authored pictures in both languages and follow the practice recommendation.
async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    const page=await ctx.newPage(), field=id=>page.locator('#'+id)
    const assert=(ok,message)=>{if(!ok) throw Error(message)}
    const changeLanguage=async language=>{
      await field('open-settings').click()
      await field('settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    const ticks=[5,20,50,140,186,223,250,283,335,456,481]
    await page.goto(root.url())
    await field('open-theory-exam').click()
    await field('te-start').click()
    await page.evaluate(ticks=>{
      const key='ajovuoro.theory-exam.v1', exam=JSON.parse(sessionStorage.getItem(key))
      for(const [offset,tick] of ticks.entries()){
        const id='kuva-koivula-scooter-turn-'+tick, index=15+offset
        const previous=exam.items.findIndex(item=>item.id===id)
        if(previous>=0) exam.items[previous]=exam.items[index]
        exam.items[index]={id,order:[0,1]}
      }
      exam.index=15
      sessionStorage.setItem(key,JSON.stringify(exam))
    },ticks)
    await page.reload()
    for(const language of ['sv','en']){
      await changeLanguage(language)
      await field('open-theory-exam').click()
      for(const [offset,tick] of ticks.entries()){
        await field('te-jump').selectOption(String(15+offset))
        await field('te-go').click()
        const image=field('theory-picture').locator('img').first()
        await image.waitFor()
        const alt=await image.getAttribute('alt')
        assert((await image.getAttribute('src')).includes('scooter-turn-'+tick+'-'),'Wrong frame for '+tick)
        assert(await field('te-title').getAttribute('lang')===language && await field('theory-picture').getAttribute('lang')===language,'Wrong picture language')
        assert(alt && (await field('theory-description').locator('p').textContent()).includes(alt),'Description and image text differ')
        assert(await field('theory-picture').locator('img').count()===([186,335].includes(tick)?2:1),'Missing comparison frame')
        assert(await field('theory-picture').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Overflow in mobile view')
      }
      await field('te-leave').click()
    }
    await field('open-theory').click()
    await field('theory-form').waitFor()
    await field('theory-leave').click()
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('ajovuoro')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result, tx=db.transaction('theory-reviews','readwrite')
        tx.objectStore('theory-reviews').put({id:'kuva-koivula-scooter-turn-335',step:0,dueDay:0})
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>reject(tx.error)
      }
    }))
    await field('open-theory').click()
    for(let i=0;i<3;i++){
      await field('theory-form').waitFor()
      if((await field('theory-question').innerText()).startsWith('Do the rider’s positions')) break
      if(i===2) throw Error('Due picture missing')
      await field('theory-answers').locator('input').first().check()
      await field('theory-submit').click()
      await field('theory-next').click()
    }
    await field('theory-answers').getByLabel('No',{exact:true}).check()
    await field('theory-submit').click()
    assert((await field('theory-reason').innerText()).startsWith('In the earlier picture'),'Wrong practice explanation')
    assert((await field('theory-law').innerText()).includes('sections 4, 24 and 52 · Legal reference checked 15/12/2026'),'Missing English source check')
    assert((await field('theory-drive-goal').innerText()).startsWith('Drive through'),'Wrong practice recommendation')
    await field('theory-drive').click()
    assert(await field('exercise').inputValue()==='koivula-scooter-turn','Wrong driving exercise')
    await changeLanguage('sv')
    await field('open-theory').click()
    assert(await field('theory-answers').getByLabel('Nej',{exact:true}).isChecked(),'Practice answer lost')
    assert((await field('theory-reason').innerText()).startsWith('På den tidigare bilden'),'Resumed feedback language did not change')
    assert((await field('theory-law').innerText()).includes('4, 24 och 52 § · Laghänvisningen kontrollerad'),'Missing Swedish source check')
    assert((await field('theory-law').getAttribute('href')).includes('/sv/lagstiftning/'),'Wrong source language')
    await field('theory-picture').locator('figcaption').filter({hasText:'Efter passagen'}).waitFor()
    return {pictures:ticks.length,languages:['sv','en'],comparisons:2,practiceDrive:true,resumed:true}
  } finally {await ctx.close()}
}
