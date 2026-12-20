// Use an isolated learner and saved exam to verify every picture and its follow-up inspection.
async root => {
  const cases=[
    ['tyres-sound',0,'ehjät','oskadade','undamaged'],['tyres-fault',1,'pullistuma','bula','bulge'],
    ['lights-sound',1,'kaksi','Två','Both'],['lights-fault',0,'pimeä','släckt','out'],
    ['coolant-sound',0,'välissä','mellan','between'],['coolant-fault',1,'alapuolella','under','below'],
    ['oil-sound',1,'sammuu','slocknar','goes out'],['oil-fault',0,'edelleen','fortsätter','stays lit'],
  ]
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try{
    await ctx.addInitScript(()=>{
      const draw=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===1 ? a.fill(63) : draw(a)
    })
    const page=await ctx.newPage(), el=id=>page.locator('#'+id)
    const click=id=>el(id).evaluate(node=>node.click())
    const choose=(id,value)=>el(id).evaluate((node,v)=>{
      node.value=v
      node.dispatchEvent(new Event('change',{bubbles:true}))
    },value)
    const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
    const assert=(ok,message)=>{if(!ok) throw Error(message)}
    await page.goto(root.url())
    await ready()
    const language=await page.evaluate(()=>new URL(location.href).searchParams.get('checkLanguage') || 'fi')
    await click('open-settings')
    await choose('settings-language',language)
    await page.locator('#settings form[method="dialog"] button').evaluate(b=>b.click())
    await click('open-theory-exam')
    await el('te-start').waitFor()
    await click('te-start')
    await el('te-questions').waitFor()
    await page.evaluate(cases=>{
      const key='ajovuoro.theory-exam.v1',attempt=JSON.parse(sessionStorage.getItem(key))
      for(const [i,[name]] of cases.entries()){
        const index=i+15,id='kuva-inspection-'+name,prev=attempt.items.findIndex(item=>item.id===id)
        if(prev>=0) attempt.items[prev]=attempt.items[index]
        attempt.items[index]={id,order:[0,1]}
      }
      attempt.index=15
      sessionStorage.setItem(key,JSON.stringify(attempt))
    },cases)
    await page.reload()
    await ready()
    await click('open-theory-exam')
    await el('te-questions').waitFor()
    const prompts=[]
    for(const [i,[name,correct]] of cases.entries()){
      await choose('te-jump',String(15+i))
      await click('te-go')
      const img=el('theory-picture').locator('img')
      await img.waitFor()
      const picture=await img.evaluate(node=>{
        const bounds=node.getBoundingClientRect()
        return {url:node.currentSrc,width:node.naturalWidth,height:node.naturalHeight,alt:node.alt,
          declared:[node.getAttribute('width'),node.getAttribute('height')].join('x'),
          scaledHeight:bounds.height,scaledWidth:bounds.width}
      })
      const labelled=name.startsWith('tyres') || name.startsWith('oil')
      assert(picture.url.includes(name+(labelled && language!=='fi'?'-'+language:'')+'-'),name+' file')
      assert(picture.width===900 && picture.height===510,name+' resolution')
      assert(picture.declared==='900x510',name+' declared as '+picture.declared)
      assert(picture.scaledWidth>0 && picture.scaledWidth<=390 &&
        Math.abs(picture.scaledWidth*510/900-picture.scaledHeight)<1,name+' mobile proportions')
      if(i===0) {
        const label={fi:'Näytä täysikokoisena',sv:'Visa i full storlek',en:'View full size'}[language]
        const zoom=el('theory-picture').getByRole('button',{name:label,exact:true})
        await zoom.press('Enter')
        const area=el('theory-picture').locator('[role=region]')
        const left=await area.evaluate(node=>{
          const box=node.querySelector('img').getBoundingClientRect()
          if(document.activeElement!==node || box.width!==900 || box.height!==510 ||
            document.documentElement.scrollWidth>innerWidth) throw Error('Inspection zoom escaped its viewport')
          return node.scrollLeft
        })
        assert(left>0,'Expected a centred close-up')
        await page.keyboard.press('ArrowRight')
        await page.waitForFunction(left=>document.activeElement.scrollLeft>left,left,{timeout:3000})
        await page.keyboard.press('Escape')
        assert(await zoom.evaluate(node=>document.activeElement===node),'Lost zoom control focus')
        assert(await img.evaluate(node=>node.clientWidth<390),'Could not fit the close-up again')
      }
      const desc=el('theory-description').locator('p')
      assert(await desc.getAttribute('lang')===language && await desc.textContent()===picture.alt,name+' alternative text')
      assert(await el('te-title').getAttribute('lang')===language,name+' title')
      prompts.push(await el('te-title').textContent())
      await el('te-answers').locator('input[value="'+(1-correct)+'"]').evaluate(node=>node.click())
    }
    await click('te-finish')
    await click('te-submit')
    for(const prompt of prompts){
      const row=el('te-mistakes').locator('li').filter({hasText:prompt})
      assert(await row.locator('p').last().getAttribute('lang')===language,'Feedback for '+prompt)
      assert((await row.locator('a').getAttribute('href')).includes(language==='sv'?'/sv/lagstiftning/2021/82':'/fi/lainsaadanto/2021/82'),'Citation for '+prompt)
    }
    await click('te-leave')
    for(const [i,[name,correct,fi,sv,en]] of cases.entries()){
      await page.evaluate(id=>new Promise((resolve,reject)=>{
        const req=indexedDB.open('ajovuoro')
        req.onerror=()=>reject(req.error)
        req.onsuccess=()=>{
          const db=req.result,tx=db.transaction('theory-reviews','readwrite')
          const reviews=tx.objectStore('theory-reviews')
          reviews.clear()
          reviews.put({id,step:0,dueDay:0})
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>reject(tx.error)
        }
      }),'kuva-inspection-'+name)
      await click('open-theory')
      for(let j=0;j<6;j++){
        await el('theory-form').waitFor()
        if(await el('theory-question').innerText()===prompts[i]) break
        if(j===5) throw Error(name+' missing due question')
        await el('theory-answers').locator('input').first().evaluate(node=>node.click())
        await click('theory-submit')
        await click('theory-next')
      }
      await el('theory-answers').locator('input[value="'+(1-correct)+'"]').evaluate(node=>node.click())
      await click('theory-submit')
      await click('theory-drive')
      assert(await el('exercise').inputValue()==='course-technical-inspection',name+' recommendation')
      await el('primary').click()
      await page.locator('[data-cabin="inspect-component"]').click()
      const reading={fi,sv,en}[language]
      await el('technical-reading').filter({hasText:reading}).waitFor()
      await el('inspection-closeup').waitFor()
      await page.reload()
      await ready()
    }
    return {language,pictures:8,examCorrections:8,matchingPracticeInspections:8}
  }finally{await ctx.close()}
}
