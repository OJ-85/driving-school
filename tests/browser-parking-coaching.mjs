import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function parkingCoaching(page,base) {
  const {by,text,ready,click,savedReplay,seek}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  async function settings(level,remap=false) {
    await click('open-settings')
    await by('settings-language').selectOption('en')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(remap) {
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      const mapping={gas:'KeyY',brake:'KeyP','mirror-center':'KeyM',signalRight:'KeyO',reverse:'Digit4',park:'KeyN'}
      for (const [action,key] of Object.entries(mapping)) await by('binding-'+action).selectOption(key)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function start(name) {
    await by('exercise').selectOption('koivula-parking-'+name)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  async function cue(pattern) {
    const hint=await text('description')
    assert.match(hint,pattern)
    assert.equal(await by('road-caption').locator('.caption-text').textContent(),hint)
    assert.ok(await by('road-caption').isVisible())
  }
  await settings('serious',true)
  await start('parallel')
  await cue(/^Reverse slowly into the space\.$/)
  for(const level of ['off','all']) {
    await click('primary')
    await settings(level)
    await click('primary')
    await page.evaluate(()=>window.advance(2))
    if(level==='off') await cue(/^Reverse slowly into the space\.$/)
  }
  await cue(/^Signal right \(O\)/)
  async function press(key) {
    await page.keyboard.down(key)
    await page.evaluate(()=>window.advance(3))
    await page.keyboard.up(key)
  }
  await press('b')
  await cue(/^Switch off the hazard lights \(B\)/)
  await press('b')
  await press('o')
  await cue(/^Check behind.*\(M\)/)
  await press('m')
  await cue(/^Hold the brake down \(P.*select R \(4\)/)
  await page.evaluate(()=>{for(let i=0;i<39;i++) window.advance(8)})
  await cue(/^Check behind you again \(M\)/)
  await click('primary')
  await click('leave')

  // Sample the screen ten times a second and react two samples later.
  // No prerecorded steering times or simulation state drive this test.
  const drives=[]
  for(const name of ['square','angled','parallel']){
    await start(name)
    const keys=await page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const pending=[],held=new Set(),used=new Set()
      function key(code,on) {
        if(held.has(code)===on)return
        if(on){held.add(code);used.add(code)}
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      for(let i=0;i<300 && el('review').hidden;i++){
        const hint=el('description').textContent
        pending.push(hint)
        const instruction=pending.length>2 ? pending.shift() : ''
        for(const letter of ['O','M','P','4','Y','A','D','N']){
          const code=letter==='4'?'Digit4':'Key'+letter
          key(code,instruction.includes('('+letter))
        }
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(el('review').hidden)throw Error('Parking timed out '+pending)
      return [...used]
    })
    assert.equal(await text('feedback-title'),'Parking completed',name+' '+await text('rule-events')+' '+keys)
    for(const code of ['KeyO','KeyD','KeyY','KeyP','KeyN']) assert.ok(keys.includes(code),name+' missing '+code)
    if(name==='parallel') {
      assert.ok(keys.includes('KeyA'))
      assert.ok(keys.indexOf('KeyM')>=0 && keys.indexOf('KeyM')<keys.indexOf('Digit4'))
    }
    drives.push(name)
  }
  async function moments(){
    const reverse=await seek('Reversing started',/ · R/)
    const axle=await seek('Rear axle crossed into the space',/ · R/)
    const parked=await seek('P selected',/ · P/)
    assert.ok(reverse<axle && axle<parked)
    return {reverse,axle,parked}
  }
  await click('review')
  const live=await moments()
  await click('primary')
  await savedReplay()
  assert.deepEqual(await moments(),live)
  return {drives,live,levels:3,expiredCheck:true}
}
