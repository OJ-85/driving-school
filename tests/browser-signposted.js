async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('ruralLanguage') || 'fi')
  const cues = {
    fi:{board:'Suunnistustaulu:', first:'Koskela ja Rantala suoraan · Kumpula oikealle', second:'Niemelä suoraan · Koskela vasemmalle · Rantala oikealle', koskela:'Määränpääsi on Koskela.', finish:'Jatka valitsemallasi tiellä'},
    sv:{board:'Orienteringstavla:', first:'Koskela och Rantala rakt fram · Kumpula till höger', second:'Niemelä rakt fram · Koskela till vänster · Rantala till höger', koskela:'Ditt mål är Koskela.', finish:'Fortsätt på den väg du har valt'},
    en:{board:'Direction sign:', first:'Koskela and Rantala straight ahead · Kumpula right', second:'Niemelä straight ahead · Koskela left · Rantala right', koskela:'Your destination is Koskela.', finish:'Continue on the road you have chosen'},
  }[language]
  const context = await root.context().browser().newContext({viewport:{width:800,height:620}})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks*(1000/60 + 0.000001)
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const guided = async () => {
      await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
      await page.locator('#guided-mode:enabled:not([aria-busy="true"])').waitFor({state:'attached'})
      await click('guided-mode')
    }
    await page.goto(root.url())
    await guided()
    for (let n=1; n<=14; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    // Each run uses the same fixed-step pedal inputs; the named village determines the turn.
    await page.locator('#lesson-language').selectOption(language)
    async function drive(wrong=false) {
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({wrong,cues,language})=>{
        const get=id=>document.getElementById(id), held=new Set(), signs=new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if(on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        let start=Infinity, side=0, reachedVillage=false
        if (!wrong && get('instructor-remark').lang !== language) throw Error('Wrong instructor language')
        for(let t=0;t<4000 && get('review').hidden;){
          const caption=get('description').textContent
          reachedVillage ||= caption.includes(cues.finish)
          if(caption.includes(cues.board)) {
            signs.add(caption)
            if (caption.includes(cues.first)) {
              if (wrong) {start=1184;side=1}
            } else if(caption.includes(cues.second)) {
              side=caption.startsWith(cues.koskela)?-1:1
              start=side<0?2960:2905
            } else throw Error('Wrong sign directions: '+caption)
          }
          hold('ArrowDown',t<41)
          hold('ArrowUp',t>=41 && t%52<9)
          hold('KeyZ',side<0 && t===start-28)
          hold('KeyX',side>0 && t===start-28)
          hold('KeyA',side<0 && t>=start && t<start+107)
          hold('KeyD',side>0 && t>=start && t<start+107)
          // Stop at each change of pedal, indicator or steering input.
          const next=[41,start-28,start-27,start,start+107].filter(tick=>tick>t)
          const ticks=Math.min(8,(t%52<9?9:52)-t%52,...next.map(tick=>tick-t))
          window.advanceFrame(ticks)
          t+=ticks
        }
        for(const code of held) hold(code,false)
        if(get('review').hidden || (!wrong && !reachedVillage)) throw Error('Missing end of signed route')
        return {result:get('feedback-title').textContent,signs:signs.size}
      },{wrong,cues,language})
    }
    for(const village of ['Koskela','Rantala']){
      const {result,signs}=await drive()
      if(result!=={fi:'Saavuit määränpäähän',sv:'Du nådde ditt mål',en:'You reached your destination'}[language]||signs!==2) throw Error(village+' '+JSON.stringify({result,signs})+' '+await page.locator('#feedback').textContent())
      await click('review')
      const turns=page.locator('#feedback-body button')
      if(await turns.count()!==2) throw Error('Missing replay decisions')
      await turns.nth(1).evaluate(node=>node.click())
      const direction = {fi:['vasemmalle','oikealle'],sv:['till vänster','till höger'],en:['left','right']}[language][village==='Koskela' ? 0 : 1]
      const second = {fi:'2. liittymä',sv:'Korsning 2',en:'Junction 2'}[language]
      if(Number(await page.locator('#timeline').inputValue())<=0 || await turns.nth(1).textContent() !== second+': '+village+' '+direction) throw Error('Replay lost the turn')
      await click('primary')
      if(village==='Koskela') await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await guided()
    const saved=await page.locator('#lesson option[value="15"]').textContent()
    if(!saved.includes('Suoritettu')) throw Error('Missing saved lesson: '+saved+' · '+await page.locator('#lesson-access').textContent())
    if (language !== 'fi') return {lesson:15,language,destinations:['Koskela','Rantala'],saved:true}
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-signposted-rantala')
    if((await drive(true)).result!=='Järvitien reittipalaute') throw Error('Wrong road accepted')
    await click('review')
    await page.getByRole('button',{name:/Valitsit toisen reitin/}).first().evaluate(node=>node.click())
    const wrongRoadTick=Number(await page.locator('#timeline').inputValue())
    if(wrongRoadTick<=0) throw Error('Replay did not seek the wrong turn')
    return {lesson:15,destinations:['Koskela','Rantala'],saved:true,wrongRoadTick}
  } finally {await context.close()}
}
