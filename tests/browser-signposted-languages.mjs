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
  async function language(value) {
    await click('open-settings')
    await by('settings-language').selectOption(value)
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  async function drive(route,turns) {
    await by('exercise').selectOption('koivula-'+route)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    const cues=await page.evaluate(({route,turns})=>{
      const detour=route==='detour-koskela',brake=detour?18:41,duration=detour?105:94
      const get=id=>document.getElementById(id)
      const held=new Set(),seen=new Set()
      const gl=document.querySelector('canvas').getContext('webgl2')
      function key(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      function inputs(t) {
        const steer=turns.find(([start])=>t>=start && t<start+duration)?.[1]
        const signal=turns.find(([start])=>t===start-28)?.[1]
        return [t<brake,t>=brake && t%52<9,steer==='L',steer==='R',signal==='L',signal==='R']
      }
      const codes=['ArrowDown','ArrowUp','KeyA','KeyD','KeyZ','KeyX']
      get('primary').click()
      window.advance()
      for (let t=0,frame=0;t<4050 && get('review').hidden;frame++) {
        seen.add(get('description').textContent)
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
      return [...seen].join(' ')
    },{route,turns})
    assert.ok(await by('review').isVisible(),route+' did not finish')
    return cues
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
  assert.match(detour,/Yellow diversion sign: Koskela right.*Yellow diversion sign: Koskela left/)
  assert.equal(await text('feedback-title'),'You rejoined Järvitie after the diversion',await text('rule-events'))
  await click('review')
  const ticks=await choices(['right','left','left','right'].map((dir,i)=>'Junction '+(i+1)+': Koskela '+dir))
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

  await page.reload()
  await ready()
  assert.match(await drive('signposted-rantala',[[1201,'R']]),/Koskela och Rantala rakt fram · Kumpula till höger/)
  assert.equal(await text('feedback-tip'),'I korsning 1 pekade pilen mot Rantala rakt fram.')
  await click('review')
  const [wrong]=await choices(['Korsning 1: Kumpula till höger'])
  await by('rule-events').getByRole('button',{name:/Du valde en annan väg/}).evaluate(node=>node.click())
  assert.equal(Number(await by('timeline').inputValue()),wrong)
}
