// Generate output/playwright/full-exam-controls.json with scripts/full-exam-fixture.mjs.
async root=>{
  const language=await root.evaluate(()=>new URL(location.href).searchParams.get('language') || 'fi')
  const labels={
    fi:{rural:'Harjuntieltä Järvitielle',destination:'Määränpääsi on Koskela.',answer:'Vastaanottajan ajo-ohje',board:'Suunnistustaulu:',pass:'Koeajo hyväksytty',time:'Ajoaika',saved:'Täysi koeajo · Hyväksytty'},
    sv:{rural:'Från Harjuntie till Järvitie',destination:'Ditt mål är Koskela.',answer:'Förarprövarens anvisning',board:'Orienteringstavla:',pass:'Godkänt körprov',time:'Körtid',saved:'Fullständigt körprov · Godkänt'},
    en:{rural:'Harjuntie to Järvitie',destination:'Your destination is Koskela.',answer:'Examiner’s instruction',board:'Direction sign:',pass:'Driving test passed',time:'Driving time',saved:'Full driving test · Passed'},
  }[language]
  const ctx=await root.context().browser().newContext({viewport:{width:1280,height:720}})
  try {
    await ctx.addInitScript(()=>{
      let pending=[],time=100
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.examStep=n=>{
        time+=n*(1000/60+.000001)
        const work=pending;pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage()
    const audio=new Set()
    page.on('response',response=>{
      const match=response.url().match(/\/assets\/(harjuntie|kyla|jarvitie)-[\w-]+\.mp3$/)
      if(match && response.ok()) audio.add(match[1])
    })
    await page.goto(root.url())
    await page.locator('#startup').waitFor({state:'hidden'})
    const fixture=await page.evaluate(async()=>{
      const res=await fetch('/output/playwright/full-exam-controls.json')
      if(!res.ok) throw Error('Run scripts/full-exam-fixture.mjs before this check')
      const {seed,stages}=await res.json()
      window.examFixtures=stages
      window.examRouteSeed=seed
      return window.examFixtures.map(({title})=>title)
    })
    const click=id=>page.locator('#'+id).evaluate(node=>node.click())
    const ready=()=>page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await ready()
    if(language!=='fi'){
      await page.locator('#open-settings').click()
      await page.locator('#settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    await click('exam-mode')
    await page.evaluate(()=>{
      const random=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=array=>array instanceof Uint32Array && array.length===1 ? array.fill(window.examRouteSeed-1) : random(array)
    })
    await page.locator('#exam-format').selectOption('full')
    if(await page.locator('#exam-streets li').count()!==6) throw Error('Missing stages on the itinerary')
    const leg=page.locator('#exam-streets li').nth(2)
    const original=await leg.textContent()
    // A repeated random draw advances to a distinct road on an explicit redraw.
    await click('change-exam-route')
    const selected=await leg.textContent()
    if(original===selected || !selected.includes('Järvitie')) throw Error('Route did not change')
    const itinerary=await page.locator('#exam-streets li').allTextContents()
    const titles=[]
    for(const [index,finnishTitle] of fixture.entries()){
      const title=language==='fi' ? finnishTitle : index===2 ? labels.rural : itinerary[index]
      await ready()
      if(index && await page.locator('#title').textContent()!==title) throw Error('Expected '+title+'; got '+await page.locator('#title').textContent())
      await click('primary')
      await page.evaluate(()=>window.examStep(1))
      const signed=index===3
      if(signed){
        await click('ask-examiner')
        const answer=await page.locator('#description').innerText()
        if(!answer.includes(labels.destination) || await page.locator('#title').innerText()!==labels.answer) throw Error('Wrong signed-stage clarification: '+answer)
        await click('primary')
        await page.evaluate(()=>window.examStep(1))
      }
      const result=await page.evaluate(async({index,signed,board})=>{
        const stage=window.examFixtures[index]
        const el=id=>document.getElementById(id)
        const held=new Set(), signs=new Set()
        const send=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        const set=(code,on)=>{
          if(held.has(code)===on) return
          if(on) held.add(code)
          else held.delete(code)
          send(code,on)
        }
        let frames=0
        for(const {input,ticks} of stage.runs){
          set('ArrowUp',input.gas);set('ArrowDown',input.brake)
          set('KeyA',input.steer===-1);set('KeyD',input.steer===1)
          set('ArrowLeft',input.look===-1);set('ArrowRight',input.look===1)
          for(const [target,key] of [['mirror-left','Digit1'],['mirror-center','Digit2'],['mirror-right','Digit3'],['shoulder-left','KeyQ'],['shoulder-right','KeyE']]) set(key,input.check===target)
          if(input.signal){const code=input.signal==='right'?'KeyX':'KeyZ';send(code,true);send(code,false)}
          if(input.selectGear){const code={P:'Digit5',R:'Digit6',N:'Digit7',D:'Digit8'}[input.selectGear];send(code,true);send(code,false)}
          if(input.cabin) document.querySelector('[data-cabin="'+input.cabin+'"]').click()
          for(let left=ticks;left>0;left-=8){
            window.examStep(Math.min(8,left))
            if(signed && el('description').textContent.includes(board)) signs.add(el('description').textContent)
            if(++frames%350===0) await new Promise(resolve=>setTimeout(resolve,0))
          }
        }
        for(const code of held) send(code,false)
        return {signs:signs.size,next:el('title').textContent}
      },{index,signed,board:labels.board})
      if(signed && result.signs!==2) throw Error('Exam did not display both destination boards')
      titles.push(title)
    }
    await page.locator('#self-assessment').waitFor()
    await page.evaluate(()=>{
      const form=document.getElementById('self-assessment')
      for(const select of form.querySelectorAll('select')) select.value='5'
      form.requestSubmit()
    })
    if(await page.locator('#title').textContent()!==labels.pass) throw Error(await page.locator('#exam-runs').textContent())
    const strengths = page.locator('#exam-evidence li')
    if (await strengths.count() !== 4 || await strengths.locator('span[lang="'+language+'"]').count() !== 4) throw Error('Missing strength for a graded area')
    const evidence = await strengths.allTextContents()
    const duration=await page.locator('#description').textContent()
    if(!duration.includes(selected) || !new RegExp(labels.time+' 4[5-9] min').test(duration)) throw Error(duration)
    const replays=page.locator('#exam-runs > li > button')
    if(await replays.count()!==6) throw Error('Missing stage replay')
    await replays.nth(2).evaluate(node=>node.click())
    await page.locator('#timeline').evaluate(node=>{node.value=String(Number(node.max)-120);node.dispatchEvent(new Event('input'))})
    if(Number(await page.locator('#timeline').inputValue())<=100000) throw Error('Rural replay did not seek to the final kilometre')
    await click('primary')
    await replays.nth(3).evaluate(node=>node.click())
    if(await page.locator('#feedback-body button').count()!==2) throw Error('Missing signed junction replay')
    await page.reload()
    await page.locator('#startup').waitFor({state:'hidden'})
    await click('open-history')
    await page.locator('#history-exam option').filter({hasText:labels.saved}).waitFor({state:'attached'})
    if(!(await page.locator('#history-exam-summary').textContent()).includes(selected)) throw Error('Archived route differs from the itinerary')
    if ((await page.locator('#history-exam-evidence li').allTextContents()).join() !== evidence.join()) throw Error('Saved strengths changed after reload')
    const savedStages=page.locator('#history-exam-runs > li > button')
    await savedStages.nth(5).waitFor()
    await savedStages.nth(2).evaluate(node=>node.click())
    await page.locator('#timeline').waitFor()
    await page.locator('#timeline').evaluate(node=>{node.value=String(Number(node.max)-120);node.dispatchEvent(new Event('input'))})
    if(Number(await page.locator('#timeline').inputValue())<=100000) throw Error('Saved rural stage ended early')
    await click('primary')
    await page.waitForFunction(()=>document.activeElement?.id==='saved-exam-run-2',null,{polling:25})
    if(audio.size!==3) throw Error('Missing rural navigation audio: '+[...audio].join(', '))
    return {duration,stages:titles,replays:6,history:true,ruralAudio:[...audio]}
  }finally{await ctx.close()}
}
