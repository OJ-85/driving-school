import assert from 'node:assert/strict'

export default async function signpostedLanguages(page,base) {
  await page.setViewportSize({width:800,height:620})
  await page.addInitScript(()=>{
    let time=0,pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.advance=(ticks=1)=>{
      time+=ticks*(1000/60+0.000001)
      const callbacks=pending
      pending=[]
      callbacks.forEach(fn=>fn(time))
    }
  })
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const text=id=>by(id).textContent()
  const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
  async function language(value,level='all') {
    await click('open-settings')
    await by('settings-language').selectOption(value)
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(value==='en') {
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      const keys={signalLeft:'N',signalRight:'O','mirror-left':'M','mirror-right':'Y','shoulder-left':'U','shoulder-right':'P'}
      for(const [action,key] of Object.entries(keys)) await by('binding-'+action).selectOption('Key'+key)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  async function drive(route,turns) {
    await by('exercise').selectOption('koivula-'+route)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    const cues=await page.evaluate(({route,turns})=>{
      const detour=route==='detour-koskela',brake=detour?18:41,duration=detour?105:94
      const get=id=>document.getElementById(id)
      const held=new Set(),seen=new Set(),tips=new Set()
      const gl=document.querySelector('canvas').getContext('webgl2')
      function key(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      function inputs(t) {
        const steer=turns.find(([start])=>t>=start && t<start+duration)?.[1]
        const side=offset=>turns.find(([start])=>t===start-offset)?.[1]
        const signal=side(170),mirror=side(144),shoulder=side(107)
        return [t<brake,t>=brake && t%52<9,steer==='L',steer==='R',signal==='L',signal==='R',
          mirror==='L',mirror==='R',shoulder==='L',shoulder==='R']
      }
      const codes=['ArrowDown','ArrowUp','KeyA','KeyD','KeyN','KeyO','KeyM','KeyY','KeyU','KeyP']
      get('primary').click()
      window.advance()
      for (let t=0,frame=0;t<4050 && get('review').hidden;frame++) {
        seen.add(get('description').textContent)
        const tip=get('sign-preparation')
        if(!tip.hidden) {
          if(tip.lang!==(detour?'en':'sv')) throw Error('Wrong practice language')
          tips.add(tip.textContent)
        }
        const keys=inputs(t)
        codes.forEach((code,i)=>key(code,keys[i]))
        // Batch unchanged inputs while preserving single-tick indicator presses.
        let ticks=1
        while (ticks<8 && inputs(t+ticks).every((v,i)=>v===keys[i])) ticks++
        window.advance(ticks)
        t+=ticks
        if (frame%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for (const code of held) key(code,false)
      if (gl.isContextLost()) throw Error('WebGL context lost during '+route)
      return {boards:[...seen].join(' '),tips:[...tips].join(' ')}
    },{route,turns})
    assert.ok(await by('review').isVisible(),route+' did not finish')
    assert.ok(await by('sign-preparation').isHidden())
    return cues
  }
  const path=id=>by(id).getAttribute('d')
  async function jump(key) {
    const row=by('junction-guide').locator('button[data-moment="'+key+'"]')
    await row.evaluate(node=>{node.click();window.advance()})
    assert.equal(await row.getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function screenshot(key) {
    if(!process.env.SIGNS_SCREENSHOTS) return
    await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
    await page.screenshot({path:'output/signs-'+key+'.png'})
  }
  async function guide(ticks,language) {
    const marks=[]
    assert.equal(await text('junction-guide-title'),language==='en'?'Signs and route choices':'Vägvisning och vägval')
    for(const [i,tick] of ticks.entries()) {
      const sign=await jump('sign-'+i)
      assert.ok(sign>(ticks[i-1]??0))
      assert.ok(await path('signposted-symbol') && await path('signposted-closure'))
      if(i===1 && language==='en') await screenshot('board')
      const turn=await jump('turn-'+i)
      assert.ok(turn>sign && turn<tick)
      const reading=await text('shared-reading')
      assert.match(reading,language==='en'?/Indicator before turn/:/Blinkers före svängen/)
      const mirror=await jump('mirror-'+i),shoulder=await jump('shoulder-'+i)
      assert.ok(sign<mirror && mirror<shoulder && shoulder<turn)
      const seconds=tick=>((turn-tick)/60).toLocaleString(language,{maximumFractionDigits:2})+' s'
      for(const tick of [mirror-26,mirror,shoulder]) assert.ok(reading.includes(seconds(tick)),reading)
      assert.ok(await by('junction-paths').isVisible() && await path('signposted-arrow') && await path('trace-player-past'))
      if(i===2) await screenshot(language)
      assert.equal(await jump('decision-'+i),tick)
      marks.push(sign,mirror,shoulder,turn,tick)
    }
    assert.ok(await jump('arrival')>ticks.at(-1))
    await jump('brake-1')
    assert.ok(await path('signposted-brake'))
    for(const tick of marks) assert.equal(await by('observations').locator('option[value="'+tick+'"]').count(),1)
    await by('observations').selectOption(String(marks[4]))
    assert.equal(Number(await by('timeline').inputValue()),marks[4])
    return marks
  }
  async function choices(labels) {
    const buttons=by('feedback-body').locator('button'),ticks=[]
    assert.deepEqual(await buttons.allTextContents(),labels)
    for (let i=0;i<labels.length;i++) {
      await buttons.nth(i).evaluate(node=>node.click())
      const tick=Number(await by('timeline').inputValue())
      assert.ok(tick>(ticks.at(-1)??0))
      ticks.push(tick)
    }
    return ticks
  }
  await page.goto(base)
  await ready()
  await language('en')
  const detour=await drive('detour-koskela',[[720,'R'],[1544,'L'],[2590,'L'],[3414,'R']])
  assert.match(detour.boards,/Yellow diversion sign: Koskela right.*Yellow diversion sign: Koskela left/)
  for(const key of ['left N','right O','(M)','(Y)','(U)','(P)','path is clear']) assert.ok(detour.tips.includes(key),detour.tips)
  assert.equal(await text('feedback-title'),'You rejoined Järvitie after the diversion',await text('rule-events'))
  await click('review')
  const ticks=await choices(['right','left','left','right'].map((dir,i)=>'Junction '+(i+1)+': Koskela '+dir))
  const marks=await guide(ticks,'en')
  await click('primary')
  await language('fi')
  assert.equal(await text('feedback-title'),'Palasit kiertotieltä Järvitielle')
  await language('sv')
  assert.match(await text('source'),/bilaga 3\.6/)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await page.reload()
  await ready()
  await click('open-history')
  await by('saved-grades').getByText('Du följde omledningsskyltarna tillbaka till Järvitie.').waitFor({state:'attached'})
  await click('history-replay')
  await by('replay-tools').waitFor()
  assert.deepEqual(await choices(['höger','vänster','vänster','höger'].map((dir,i)=>'Korsning '+(i+1)+': Koskela till '+dir)),ticks)

  assert.deepEqual(await guide(ticks,'sv'),marks)

  await page.reload()
  await ready()
  for(const level of ['serious','off']) {
    await language('sv',level)
    const quiet=await drive('signposted-rantala',[[1201,'R']])
    assert.match(quiet.boards,/Koskela och Rantala rakt fram · Kumpula till höger/)
    assert.equal(quiet.tips,'')
    await page.reload()
    await ready()
  }
  await language('sv')
  const missed=await drive('signposted-rantala',[[1201,'R']])
  assert.match(missed.boards,/Koskela och Rantala rakt fram · Kumpula till höger/)
  assert.match(missed.tips,/höger sidospegel \(Y\).*höger axel \(P\)/)
  assert.equal(await text('feedback-tip'),'I korsning 1 pekade pilen mot Rantala rakt fram.')
  await click('review')
  const [wrong]=await choices(['Korsning 1: Kumpula till höger'])
  await jump('turn-0')
  assert.match(await text('shared-reading'),/Höger sidospegel.*\s+Före svängen · Över höger axel/)
  await page.setViewportSize({width:390,height:844})
  assert.equal(await jump('direction'),wrong)
  assert.equal(await path('signposted-closure'),'')
  assert.match(await text('shared-reading'),/Rantala rakt fram\s+Ditt val · Kummuntie till höger/)
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  await screenshot('wrong')
  await by('rule-events').getByRole('button',{name:/Du valde en annan väg/}).evaluate(node=>node.click())
  assert.equal(Number(await by('timeline').inputValue()),wrong)
  return {marks,wrong,levels:3}
}
