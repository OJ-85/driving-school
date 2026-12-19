// Exercise the catalog through the player, including the cockpit at the scored instant.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    await context.addInitScript(()=>{
      let time=0, pending=[]
      window.requestAnimationFrame=callback=>pending.push(callback)
      window.nextClipFrame=()=>{
        time+=150
        const callbacks=pending
        pending=[]
        callbacks.forEach(callback=>callback(time))
      }
    })
    const page=await context.newPage()
    await page.goto(root.url())
    await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
    const params=new URL(page.url()).searchParams
    const requested=params.get('checkLanguage')
    const batch=params.get('clipBatch')
    if(batch!==null && !/^[1-5]$/.test(batch)) throw Error('clipBatch must be 1 to 5')
    const languages=requested ? [requested] : ['en','sv']
    const results=[]
    for(const language of languages){
      const ids=await page.evaluate(language=>{
        const el=id=>document.getElementById(id)
        el('open-settings').click()
        el('settings-language').value=language
        el('settings-language').dispatchEvent(new Event('change',{bubbles:true}))
        document.querySelector('#settings form[method="dialog"] button').click()
        el('open-clips').click()
        const options=Array.from(el('clip-select').options)
        if(options.length!==50 || options.some(option=>option.lang!==language || !option.text.trim())) throw Error('Incomplete '+language+' catalog')
        return options.map(option=>option.value)
      },language)
      // Split the 50 replays into five groups for local software rendering.
      const selected=batch ? ids.slice((Number(batch)-1)*10,Number(batch)*10) : ids
      for(const id of selected){
        await page.locator('#clip-select').evaluate((select,id)=>{
          select.value=id
          select.dispatchEvent(new Event('change',{bubbles:true}))
        },id)
        await page.waitForFunction(()=>!document.getElementById('clip-start').disabled,null,{polling:25})
        await page.evaluate(({id,language})=>{
          const el=id=>document.getElementById(id)
          const check=(ok,what)=>{if(!ok) throw Error(language+' '+id+' '+what)}
          const cue=el('clip-instructions').querySelector('span')
          check(cue.lang===language && cue.textContent.trim(),'instructions')
          window.nextClipFrame()
          el('clip-start').click()
          for(let i=0;i<1000 && el('clip-feedback').hidden;i++) window.nextClipFrame()
          check(!el('clip-feedback').hidden,'playback')
          const missed={fi:'Havainto jäi tekemättä',en:'No response recorded',sv:'Ingen observation registrerades'}
          check(el('clip-result').textContent===missed[language],'result')
          const feedback=el('clip-explanation'), source=el('clip-source')
          check(feedback.lang===language && feedback.textContent.length>20,'explanation')
          check(source.lang===language && source.hreflang===(language==='sv'?'sv':'fi'),'citation')
          const date={fi:'Lakiviite tarkistettu 19.12.2026',sv:'Laghänvisningen kontrollerad 19.12.2026',en:'Legal reference checked 19/12/2026'}
          check(source.textContent.endsWith(date[language]),'review date')
          check(source.href.includes(language==='sv'?'/sv/lagstiftning/2018/729':'/fi/lainsaadanto/2018/729'),'source link')
          if(id==='peltotie-vireys') check(source.textContent.includes({fi:'17 ja 48 §',sv:'17 och 48 §',en:'sections 17 and 48'}[language]),'clip-specific reference')
          check(document.documentElement.scrollWidth<=innerWidth,'mobile width')
          const cockpit={
            'peltotie-puhelin':{fi:'viesti',en:'message',sv:'meddelande'},
            'peltotie-kutsukortti':{fi:'kesäjuhliin',en:'summer party',sv:'sommarfest'},
            'peltotie-vireys':{fi:'silmäluomet',en:'eyelids',sv:'ögonlocken'},
          }
          if(cockpit[id]){
            el('clip-cue').click()
            window.nextClipFrame()
            const panel=el('attention-panel')
            check(!panel.hidden && panel.lang===language,'cockpit panel')
            check(el('attention-cue').textContent.toLowerCase().includes(cockpit[id][language]),'cockpit cue')
          }
        },{id,language})
      }
      results.push({language,clips:selected.length})
      await page.locator('#clip-leave').evaluate(button=>button.click())
    }
    return results
  } finally {await context.close()}
}
