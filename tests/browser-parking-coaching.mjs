import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'
import parking from '../src/content/parking.json' with {type:'json'}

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
    await by('exercise').selectOption(parking.scenarios[name].id)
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
  async function drive(name) {
    await start(name)
    const {keys,park,signs}=await page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      let park=''
      const signs=new Set(),pending=[],held=new Set(),used=new Set()
      function key(code,on) {
        if(held.has(code)===on)return
        if(on){held.add(code);used.add(code)}
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      for(let i=0;i<800 && el('review').hidden && el('disc-panel').hidden;i++){
        const hint=el('description').textContent
        if(hint.includes('select P (N)')) park=hint
        if(hint.includes('C37 No stopping')) signs.add('C37')
        if(hint.includes('C38 No parking')) signs.add('C38')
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
      if(el('review').hidden && el('disc-panel').hidden)throw Error('Parking timed out '+pending)
      return {keys:[...used],park,signs:[...signs]}
    })
    if(name==='disc') {
      assert.match(await text('disc-arrival'),/Arrival time 10:17/)
      await page.getByLabel('Time on disc').fill('10:30')
      await click('disc-submit')
      await page.evaluate(()=>window.advance())
    }
    const title=name==='passenger'?'You dropped off your passenger safely':'Parking completed'
    assert.equal(await text('feedback-title'),title,name+' '+await text('rule-events')+' '+keys)
    for(const code of ['KeyO','KeyD','KeyY','KeyP','KeyN']) assert.ok(keys.includes(code),name+' missing '+code)
    assert.match(park,/Hold the brake down \(P.*select P \(N\)/)
    assert.equal(await by('rule-events').locator('li').count(),0)
    return {keys,park,signs}
  }
  const drives=[]
  for(const name of ['passenger','shopping','disc','junction','crosswalk','square','angled','parallel']){
    const {keys,park,signs}=await drive(name)
    if(name==='passenger'){
      assert.deepEqual(signs,['C37'])
      assert.match(park,/C38 · Brief stop/)
    }
    if(name==='shopping'||name==='disc'){
      assert.deepEqual(signs,['C37','C38'])
      assert.match(park,/E2 Parking/)
    }
    if(name==='junction'||name==='crosswalk'){
      const gap=park.match(/([\d.]+) m before the (junction|crossing)/)
      assert.ok(gap && Number(gap[1])>=5,park)
      assert.ok((await text('feedback-body')).includes(gap[0]))
    }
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
