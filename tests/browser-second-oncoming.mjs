import assert from 'node:assert/strict'

export default async function secondOncoming(page,base) {
  await page.setViewportSize({width:800,height:620})
  await page.addInitScript(()=>{
    let time=0,pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.advance=ticks=>{
      time+=ticks*(1000/60+.000001)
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
    await by('graphics-quality').selectOption('low')
    await by('settings-language').selectOption(value)
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  async function drive(pass) {
    await by('exercise').selectOption('peltotie-second-car')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    assert.match(await text('title'),/Two oncoming cars/)
    const cues=await page.evaluate(pass=>{
      const get=id=>document.getElementById(id)
      const held=new Set(),seen=new Set()
      function key(code,on) {
        if(held.has(code)===on)return
        if(on)held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      get('primary').click()
      window.advance(1)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const actions=pass ? [288,300,315,1230,1245] : []
      for(let t=0,n=0;t<3100 && get('review').hidden;n++) {
        const cue=get('description').textContent
        seen.add(cue)
        key('Digit1',t===actions[0])
        key('KeyQ',t===actions[1])
        key('KeyZ',t===actions[2])
        key('Digit3',t===actions[3])
        key('KeyX',t===actions[4])
        key('ArrowUp',Number(get('speed').textContent)<(pass && t>=280?78:42))
        key('KeyA',cue.startsWith('Steer left'))
        key('KeyD',cue.startsWith('Steer right'))
        const next=actions.find(at=>at>t)??Infinity
        const turning=pass && (t>=315 && t<450 || t>=1245 && t<1390)
        const ticks=actions.includes(t)||turning ? 1 : Math.min(8,next-t)
        window.advance(ticks)
        t+=ticks
        if(n%25===24)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(gl.isContextLost())throw Error('WebGL context lost on Peltotie')
      return [...seen].join(' ')
    },pass)
    assert.match(cues,/behind the first oncoming car.*Judge the gap/)
    assert.equal(await text('feedback-title'),pass?'Safe overtake':'You kept a safe following distance',await text('rule-events'))
    assert.equal(await by('rule-events').locator('li').count(),0)
    await click('review')
    const first=await seek('First oncoming car alongside')
    const second=await seek('Second oncoming car alongside')
    assert.ok(second>first)
    if(pass) {
      assert.ok(await seek('Started overtaking')>first)
      assert.ok(await seek('Overtake completed in your lane')<second)
    } else assert.match(cues,/Stay behind/)
    return [first,second]
  }
  async function seek(label) {
    const option=by('observations').locator('option').filter({hasText:label})
    assert.equal(await option.count(),1,label)
    const value=await option.getAttribute('value')
    await by('observations').selectOption(value)
    assert.equal(await by('timeline').inputValue(),value)
    return Number(value)
  }
  await page.goto(base)
  await ready()
  await language('en')
  const follow=await drive(false)
  await click('primary')
  const pass=await drive(true)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await click('primary')
  await language('sv')
  await page.reload()
  await ready()
  await click('open-history')
  await by('history-replay').waitFor()
  await click('history-replay')
  await by('replay-tools').waitFor()
  assert.equal(await seek('Första mötande bilen jämsides'),pass[0])
  assert.equal(await seek('Andra mötande bilen jämsides'),pass[1])
  return {follow,pass}
}
