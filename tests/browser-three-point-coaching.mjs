import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function threePointCoaching(page,base) {
  const {by,text,ready,click,reload,seek,savedReplay}=await replayBrowser(page)
  const keys={gas:'M',brake:'P',drive:'N',reverse:'V',steerLeft:'J',steerRight:'L',signalLeft:'U',
    'mirror-left':'B','mirror-right':'H','shoulder-left':'C','shoulder-right':'F'}
  await page.setViewportSize({width:390,height:844})
  await page.goto(base+'?seed=fixed')
  await ready()
  async function start(level){
    await click('open-settings')
    await by('settings-language').selectOption('en')
    if(level==='all')await by('graphics-quality').selectOption('low')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(level==='all'){
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      for(const [name,letter] of Object.entries(keys))await by('binding-'+name).selectOption('Key'+letter)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
    await by('exercise').selectOption('course-three-point-turn')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  await start('all')
  const actions=await page.evaluate(keys=>{
    const el=id=>document.getElementById(id)
    const gl=document.querySelector('canvas').getContext('webgl2')
    const strip=el('road-caption'),action=strip.querySelector('.drive-action')
    const held=new Set(),pending=[],seen=[]
    function key(letter,on){
      if(held.has(letter)===on)return
      if(on)held.add(letter)
      else held.delete(letter)
      window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'Key'+letter,bubbles:true}))
    }
    for(let i=0;i<400 && el('review').hidden;i++){
      const cue=action.textContent,box=action.getBoundingClientRect()
      if(strip.hidden || !cue || !el('description').textContent.startsWith(cue) ||
        !box.height || box.top<0 || box.left<0 || box.right>innerWidth || box.bottom>innerHeight)
        throw Error('Missing or clipped controls '+el('description').textContent)
      if(seen.at(-1)!==cue)seen.push(cue)
      // Read every 100 ms and react 400 ms later. No speedometer or state shortcuts.
      pending.push(cue)
      const delayed=pending.length>4 ? pending.shift() : ''
      for(const letter of Object.values(keys))key(letter,delayed.includes('('+letter+')'))
      window.advance(6)
      if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    }
    for(const letter of held)key(letter,false)
    if(gl.isContextLost() || el('review').hidden)throw Error('Turn unfinished '+pending)
    return seen
  },keys)
  for(const [i,steps] of [
    ['mirror (B)','shoulder (C)','Signal left (U)','select D (N)','Steer left (J)'],
    ['mirror (H)','shoulder (F)','select R (V)','Steer right (L)'],
    ['mirror (B)','shoulder (C)','select D (N)','Steer left (J)'],
  ].entries()){
    const cues=actions.filter(x=>x.startsWith((i+1)+'/3')).join(' ')
    let prior=-1
    for(const step of [...steps,'accelerator gently (M)','Release the accelerator','Stop now (P)']){
      const index=cues.indexOf(step,prior+1)
      assert.ok(index>prior,step+' missing or out of order in '+cues)
      prior=index
    }
  }
  assert.equal(await text('rule-events'),'')
  assert.match(await text('feedback-body'),/turned the car around/)
  await savedReplay()
  const first=await seek('First stop',/D · 0 km\/h/)
  const shoulder=await seek('Over the right shoulder',/Over the right shoulder/)
  const back=await seek('Reversing completed',/R · 0 km\/h/)
  const finish=await seek('Stopped in the target bay',/D · 0 km\/h/)
  assert.ok(first<shoulder && shoulder<back && back<finish)
  await reload()
  for(const level of ['serious','off']){
    await start(level)
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    assert.match(await text('description'),/left side mirror \(B\)/)
    await click('primary')
    await click('leave')
  }
  return {first,shoulder,back,finish,delayMs:400}
}
