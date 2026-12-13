import assert from 'node:assert/strict'

export default async function junctionLanguages(page,base) {
  await page.setViewportSize({width:960,height:680})
  await page.addInitScript(()=>{
    let time=0, pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.advance=()=>{
      time+=8*1000/60+0.000001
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
  async function drive(waitFrames) {
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const cue=await text('description')
    await page.evaluate(wait=>{
      const held=new Set()
      function key(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      const gl=document.querySelector('canvas').getContext('webgl2')
      window.advance()
      for (let i=0;i<240 && document.getElementById('review').hidden;i++) {
        key('ArrowLeft',i<3)
        key('ArrowRight',i>=3 && i<6)
        key('ArrowDown',i<wait)
        key('ArrowUp',i>=wait)
        window.advance()
        if (i%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for (const code of held) key(code,false)
      if (gl.isContextLost()) throw Error('WebGL context lost during the junction drive')
    },waitFrames)
    assert.ok(await by('review').isVisible(),'Drive did not reach the result screen')
    return cue
  }
  async function marker(label) {
    const tick=await by('observations').locator('option').filter({hasText:label}).getAttribute('value')
    await by('observations').selectOption(tick)
    assert.equal(await by('timeline').inputValue(),tick)
    return Number(tick)
  }
  await page.goto(base)
  await ready()
  await language('sv')
  for (const [id,weather] of [['koivula-rain-yield','Sommar · regn och våt väg'],['koivula-snowbank-yield','Vinter · snötäckt väg']]) {
    await by('exercise').selectOption(id)
    assert.equal(await text('conditions'),weather)
  }
  await by('exercise').selectOption('koivula-tram-crossing')
  assert.equal(await text('other-label'),'Spårvagn')
  assert.match(await drive(75),/spårvagn.*vänster/i)
  assert.match(await text('feedback-body'),/obehindrat till hållplatsen/)
  assert.match(await text('feedback-tip'),/utan trafikljus/)
  await click('review')
  const passed=await marker('Spårvagnens bakre del passerade')
  const stopped=await marker('Spårvagnen stannade vid hållplatsen')
  assert.ok(passed>0 && passed<stopped)
  await click('primary')
  await language('en')
  assert.equal(await text('title'),'Tram approaching from the left')
  assert.match(await text('feedback-body'),/crossed the tracks safely/)
  await page.reload()
  await ready()
  await click('open-history')
  await by('saved-grades').getByText('You gave the tram a clear path.').waitFor({state:'attached'})
  await click('history-replay')
  await by('replay-tools').waitFor()
  assert.equal(await text('other-label'),'Tram')
  assert.equal(await marker('Rear of the tram cleared your path'),passed)
  assert.equal(await marker('Tram reached the stop'),stopped)
  await page.reload()
  await ready()
  await by('exercise').selectOption('koivula-right')
  await drive(50)
  assert.equal(await text('feedback-title'),'You gave the car from the right room')
  assert.equal(await text('sample'),'Watch an example mistake')
  await click('sample')
  assert.equal(await text('title'),'Example drive')
  assert.match(await text('description'),/yellow car/)
  assert.equal(await text('feedback-title'),'Give way to traffic from the right')
  await click('primary')
  assert.equal(await text('feedback-title'),'You gave the car from the right room')
  await page.reload()
  await ready()
  await by('exercise').selectOption('koivula-yield')
  await by('traffic-density').selectOption('busy')
  await drive(0)
  assert.match(await text('description'),/Traffic density · Heavy/)
  await language('sv')
  await click('review')
  assert.match(await text('description'),/Trafiktäthet · Livlig/)
  await page.reload()
  await ready()
  await click('open-history')
  await by('history-replay').waitFor()
  await click('history-replay')
  await by('replay-tools').waitFor()
  assert.match(await text('description'),/Trafiktäthet · Livlig/)
  await page.reload()
  await ready()
  await by('exercise').selectOption('koivula-emergency-crossing')
  assert.equal(await text('other-label'),'Ambulans')
  assert.match(await drive(40),/Siren och blåljus/)
  assert.match(await text('feedback-body'),/utan att hindra ambulansen/)
  await click('review')
  const ambulance=await marker('Ambulansen passerade din färdlinje')
  assert.ok(ambulance>0)
  await page.reload()
  await ready()
  await language('en')
  await by('exercise').selectOption('koivula-unsignaled-turn')
  assert.match(await drive(0),/oncoming car is approaching/)
  assert.match(await text('rule-events'),/Collision with a turning car/)
  assert.match(await text('feedback-tip'),/turning left must signal/)
  await click('review')
  const turn=await marker('Oncoming car started turning')
  await by('rule-events').getByRole('button',{name:/Collision with a turning car/}).first().evaluate(node=>node.click())
  assert.ok(turn>0 && Number(await by('timeline').inputValue())>turn)
  return {passed,stopped,sample:true,density:'busy',ambulance,turn}
}
