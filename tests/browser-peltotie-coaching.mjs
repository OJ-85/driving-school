import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'
import overtaking from '../src/content/overtaking.json' with {type:'json'}

export default async function peltotieCoaching(page,base) {
  const {by,text,ready,click,savedReplay}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  async function settings(level,remap=false) {
    await click('open-settings')
    await by('settings-language').selectOption('en')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(remap) {
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      const keys={gas:'M',brake:'P',signalLeft:'N','mirror-left':'Y','shoulder-left':'O'}
      for (const [action,key] of Object.entries(keys)) await by('binding-'+action).selectOption('Key'+key)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function start(name) {
    await by('exercise').selectOption(overtaking.scenarios[name].id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  await settings('serious',true)
  await start('pass')
  for(const level of ['serious','off','all']) {
    if(level!=='serious') {
      await click('primary')
      await settings(level)
      await click('primary')
      await page.evaluate(()=>window.advance(2))
    }
    const cue=await text('description')
    assert.equal(await by('road-caption').locator('.caption-text').textContent(),cue)
    if(level!=='all')assert.doesNotMatch(cue,/\(|4 s|Steer|accelerator/)
  }
  async function press(letter) {
    await page.keyboard.down(letter)
    await page.evaluate(()=>window.advance(3))
    await page.keyboard.up(letter)
    return text('description')
  }
  assert.doesNotMatch(await press('n'),/Steer left/)
  await page.evaluate(()=>{for(let i=0;i<38;i++)window.advance(8)})
  assert.match(await text('description'),/left mirror \(Y/)
  assert.match(await press('y'),/left shoulder \(O/)
  assert.match(await press('o'),/^Steer left/)
  // Let the opportunity lapse without accelerating or changing lanes.
  await page.evaluate(()=>{for(let i=0;i<12;i++)window.advance(8)})
  assert.match(await text('description'),/Stay in your lane. There is no room to pass/)
  await click('primary')
  await click('leave')

  const drives=[]
  for(const [name,title] of [['meet','Oncoming traffic passed safely'],['choice','You kept a safe following distance'],['suddenStop','You kept a safe distance under braking']]){
    await start(name)
    // Follow the displayed pedals two samples after seeing the prompt.
    const result=await page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const pending=[],held=new Set(),seen=new Set()
      function key(code,on) {
        if(held.has(code)===on)return
        if(on)held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      for(let i=0;i<550 && el('review').hidden;i++){
        const hint=el('description').textContent
        const caption=el('road-caption')
        if(caption.hidden||caption.querySelector('.caption-text').textContent!==hint)throw Error('Missing caption '+hint)
        if(hint.includes('Steer left'))throw Error('Unexpected lane change '+hint)
        if(hint.includes('4 s'))seen.add('gap')
        if(hint.includes('Judge the gap'))seen.add('decision')
        if(hint.includes('brake lights ahead are on'))seen.add('lights')
        if(hint.includes('Keep the brake down (P') && Number(el('speed').textContent)===0)seen.add('stopped')
        if(hint.includes('moving again')&&hint.includes('(M'))seen.add('restart')
        pending.push(hint)
        const instruction=pending.length>2 ? pending.shift() : ''
        key('KeyM',instruction.includes('(M'))
        key('KeyP',instruction.includes('(P'))
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(el('review').hidden)throw Error('Timed out '+pending)
      return [...seen]
    })
    assert.equal(await text('feedback-title'),title,name+' '+await text('rule-events'))
    assert.equal(await by('rule-events').locator('li').count(),0)
    assert.deepEqual(result,name==='suddenStop'?['gap','lights','stopped','restart']:name==='choice'?['gap','decision']:['gap'])
    drives.push(result)
  }
  async function moments(){
    async function jump(key) {
      const row=by('junction-guide').locator('[data-moment^="'+key+'"]')
      assert.equal(await row.count(),1,key)
      await row.evaluate(node=>{node.click();window.advance()})
      return Number(await by('timeline').inputValue())
    }
    const lead=await jump('lead-brake'),response=await jump('brake-')
    assert.ok(response-lead>=12 && response-lead<=19)
    assert.ok(await by('pass-pedal').getAttribute('d'))
    return {lead,response}
  }
  await click('review')
  const live=await moments()
  await click('primary')
  await savedReplay()
  assert.deepEqual(await moments(),live)
  return {drives,live}
}
