// Generate output/playwright/full-exam-controls.json with scripts/full-exam-fixture.mjs.
async (root,{language:requested,controls,prepare}={})=>{
  const language=requested ?? await root.evaluate(()=>new URL(location.href).searchParams.get('language') || 'fi')
  const labels={
    fi:{rural:'Harjuntieltä Järvitielle',destination:'Määränpääsi on Koskela.',answer:'Vastaanottajan ajo-ohje',board:'Suunnistustaulu:',pass:'Koeajo hyväksytty',time:'Ajoaika',saved:'Täysi koeajo · Hyväksytty'},
    sv:{rural:'Från Harjuntie till Järvitie',destination:'Ditt mål är Koskela.',answer:'Förarprövarens anvisning',board:'Orienteringstavla:',pass:'Godkänt körprov',time:'Körtid',saved:'Fullständigt körprov · Godkänt'},
    en:{rural:'Harjuntie to Järvitie',destination:'Your destination is Koskela.',answer:'Examiner’s instruction',board:'Direction sign:',pass:'Driving test passed',time:'Driving time',saved:'Full driving test · Passed'},
  }[language]
  const ctx=await root.context().browser().newContext({viewport:{width:1280,height:720},deviceScaleFactor:0.5})
  try {
    await prepare?.(ctx)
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
    // The local release verifier supplies inputs from Node after stopping its server.
    const fixture=controls ?? await page.evaluate(async()=>{
      const res=await fetch('output/playwright/full-exam-controls.json')
      if(!res.ok) throw Error('Run scripts/full-exam-fixture.mjs before this check')
      return res.json()
    })
    const click=id=>page.locator('#'+id).evaluate(node=>node.click())
    const ready=()=>page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await ready()
    if(!prepare && language!=='fi'){
      await page.locator('#open-settings').click()
      await page.locator('#settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    await click('exam-mode')
    await page.evaluate(seed=>{
      const random=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=array=>array instanceof Uint32Array && array.length===1 ? array.fill(seed-1) : random(array)
    },fixture.seed)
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
    let restoredAt=0
    for(const [index,{title:finnishTitle,id,ticks,runs}] of fixture.stages.entries()){
      if(prepare) console.log('Driving',index+1,id,ticks,'ticks')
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
      const drive=(commands,partial=false)=>page.evaluate(async({id,commands,partial,signed,board})=>{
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
        for(const {input,ticks} of commands){
          set('ArrowUp',input.gas);set('ArrowDown',input.brake)
          set('KeyA',input.steer===-1);set('KeyD',input.steer===1)
          set('ArrowLeft',input.look===-1);set('ArrowRight',input.look===1)
          for(const [target,key] of [['mirror-left','Digit1'],['mirror-center','Digit2'],['mirror-right','Digit3'],['shoulder-left','KeyQ'],['shoulder-right','KeyE']]) set(key,input.check===target)
          if(input.signal){const code=input.signal==='right'?'KeyX':'KeyZ';send(code,true);send(code,false)}
          if(input.selectGear){const code={P:'Digit5',R:'Digit6',N:'Digit7',D:'Digit8'}[input.selectGear];send(code,true);send(code,false)}
          if(input.cabin) document.querySelector('[data-cabin="'+input.cabin+'"]').click()
          for(let left=ticks;left>0;left-=8){
            window.examStep(Math.min(8,left))
            if(!el('sign-preparation').hidden) throw Error('A practice hint was shown during the driving test')
            if(signed && el('description').textContent.includes(board)) signs.add(el('description').textContent)
            if(++frames%350===0) await new Promise(resolve=>setTimeout(resolve,0))
          }
        }
        for(const code of held) send(code,false)
        if((el('drive-panel').dataset.mode==='drive')!==partial) throw Error('Unexpected stage boundary: '+id+' '+el('description').textContent)
        return {signs:signs.size,next:el('title').textContent}
      },{id,commands,partial,signed,board:labels.board})
      let start=0
      if(index===2){
        // Release the steering on a straight stretch before pausing. The
        // remaining keyboard commands must still finish the very same route.
        for(const run of runs){
          restoredAt+=run.ticks
          start++
          if(restoredAt>=25*60*60 && !run.input.steer && run.ticks>=32) break
        }
        if(start===runs.length) throw Error('No rural pause point')
        await drive(runs.slice(0,start),true)
        await click('primary')
        await page.locator('#exam-pause-saved').waitFor()
        const saved=await page.evaluate(async()=>{
          const key=localStorage.getItem('ajovuoro.exam-in-progress')
          if(!key?.startsWith('idb:')) throw Error('Expected the long drive in IndexedDB')
          const db=await new Promise(ok=>{const open=indexedDB.open('ajovuoro');open.onsuccess=()=>ok(open.result)})
          const read=db.transaction('exam-drafts').objectStore('exam-drafts').get(key)
          db.close()
          const value=JSON.parse(await new Promise((ok,fail)=>{read.onsuccess=()=>ok(read.result);read.onerror=()=>fail(read.error)}))
          return {completed:value.stages.length,ticks:value.paused.runs.reduce((n,run)=>n+run.ticks,0)}
        })
        if(saved.completed!==2 || saved.ticks!==restoredAt) throw Error('Missing rural inputs')
        await page.reload()
        await page.locator('#startup').waitFor({state:'hidden'})
        await click('exam-mode')
        await page.locator('#resume-exam').waitFor()
        await click('resume-exam')
        await page.locator('#exam-pause-saved').waitFor()
        if(await page.locator('#drive-panel').getAttribute('data-mode')!=='paused') throw Error('Reload started driving')
        await click('primary')
        await page.evaluate(()=>window.examStep(1))
      }
      const result=await drive(runs.slice(start))
      if(signed && result.signs!==2) throw Error('Exam did not display both destination boards')
      titles.push(title)
    }
    await page.locator('#self-assessment').waitFor()
    if(await page.locator('#exam-report').isVisible()) throw Error('Result visible before self-assessment')
    await page.evaluate(()=>{
      const form=document.getElementById('self-assessment')
      for(const select of form.querySelectorAll('select')) select.value='5'
      form.requestSubmit()
    })
    if(await page.locator('#title').textContent()!==labels.pass) throw Error(await page.locator('#exam-runs').textContent())
    const grades=await page.locator('#exam-grades tr').evaluateAll(rows=>rows.map(row=>Number(row.cells[2].textContent)))
    if(grades.length!==4 || grades.some(grade=>grade!==5)) throw Error('Unexpected game grades: '+grades)
    const strengths = page.locator('#exam-evidence li')
    if (await strengths.count() !== 4 || await strengths.locator('span[lang="'+language+'"]').count() !== 4) throw Error('Missing strength for a graded area')
    const evidence = await strengths.allTextContents()
    const duration=await page.locator('#description').textContent()
    const solo={fi:'Ajoit maantieosuuden ilman nopeutusta.',sv:'Du körde landsvägssträckan utan snabbspolning.',en:'You drove the rural stage without fast-forward.'}[language]
    if(await page.locator('#description .rural-time').textContent()!==solo) throw Error('Manual stage reported as assisted')
    if(!duration.includes(selected) || !new RegExp(labels.time+' 4[5-9] min').test(duration)) throw Error(duration)
    async function replayStages(list,saved){
      const buttons=page.locator('#'+list+' > li > button')
      await buttons.nth(5).waitFor()
      if(await buttons.count()!==6) throw Error('Missing stage replay')
      const results=[]
      for(const [index,{id,ticks}] of fixture.stages.entries()){
        const button=buttons.nth(index)
        await button.evaluate(node=>node.click())
        const timeline=page.locator('#timeline')
        await timeline.waitFor()
        const end=Number(await timeline.getAttribute('max'))
        if(end!==ticks) throw Error(id+' replay ended at '+end+' instead of '+ticks)
        if(index===3 && await page.locator('#feedback-body button').count()!==2) throw Error('Missing signed junction replay')
        const seek=index===2 ? end-120 : end
        if(index===2 && seek<=100000) throw Error('Rural stage ended early')
        await timeline.evaluate((node,tick)=>{
          node.value=String(tick)
          node.dispatchEvent(new Event('input'))
          window.examStep(1)
        },seek)
        if(Number(await timeline.inputValue())!==seek) throw Error('Seek failed for '+id)
        const timestamp=await page.locator('#timestamp').textContent()
        results.push({id,end,seek,timestamp})
        await click('primary')
        if(saved) await page.waitForFunction(i=>document.activeElement?.id==='saved-exam-run-'+i,index,{polling:25})
      }
      return results
    }
    const live=await replayStages('exam-runs',false)
    await page.locator('#exam-save-status').waitFor({state:'hidden'})
    await page.reload()
    await page.locator('#startup').waitFor({state:'hidden'})
    await click('open-history')
    await page.locator('#history-exam option').filter({hasText:labels.saved}).waitFor({state:'attached'})
    if(!(await page.locator('#history-exam-summary').textContent()).includes(selected)) throw Error('Archived route differs from the itinerary')
    if(await page.locator('#history-exam-summary .rural-time').textContent()!==solo) throw Error('Manual stage changed after reload')
    if ((await page.locator('#history-exam-evidence li').allTextContents()).join() !== evidence.join()) throw Error('Saved strengths changed after reload')
    const saved=await replayStages('history-exam-runs',true)
    if(JSON.stringify(saved)!==JSON.stringify(live)) throw Error('Replays changed after reload')
    if(audio.size!==3) throw Error('Missing rural navigation audio: '+[...audio].join(', '))
    const {seed,roadTicks,highwayTicks,used80}=fixture
    return {duration,seed,roadTicks,highwayTicks,used80,restoredAt,grades,stages:titles,replays:saved,history:true,ruralAudio:[...audio]}
  }finally{await ctx.close()}
}
