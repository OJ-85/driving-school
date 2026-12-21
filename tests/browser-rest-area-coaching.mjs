import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function restAreaCoaching(page,base) {
  const {by,text,ready,click,language,savedReplay}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  await click('open-settings')
  await by('settings-language').selectOption('en')
  await by('graphics-quality').selectOption('low')
  await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
  const keys={gas:'M',brake:'O',signalRight:'T',steerLeft:'J',steerRight:'L',park:'P',retry:'Y'}
  for(const [action,key] of Object.entries(keys))await by('binding-'+action).selectOption('Key'+key)
  await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  await by('exercise').selectOption('peltotie-fatigue')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  // Ignore the entrance until the coach withdraws the chance to turn.
  await page.evaluate(()=>{
    const hint=()=>document.getElementById('description').textContent
    for(let i=0;i<100 && !hint().includes('(Y');i++){
      if(hint().includes('(L') || hint().includes('(P'))throw Error('Early turn or Park '+hint())
      window.advance(6)
    }
  })
  assert.match(await text('description'),/Stay in your lane and retry \(Y/)
  await page.keyboard.press('y')
  const seen=await page.evaluate(keys=>{
    const el=id=>document.getElementById(id)
    const gl=document.querySelector('canvas').getContext('webgl2')
    const held=new Set(),stages=new Set(),queue=[]
    function key(code,on){
      if(held.has(code)===on)return
      if(on)held.add(code)
      else held.delete(code)
      window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
    }
    window.advance()
    for(let i=0;i<200 && el('review').hidden;i++){
      const hint=el('description').textContent
      const caption=el('road-caption')
      if(caption.hidden||caption.querySelector('.caption-text').textContent!==hint)throw Error('Missing caption '+hint)
      if(hint.includes('Signal right (T'))stages.add('signal')
      if(hint.includes('Rest area in about'))stages.add('approach')
      if(hint.includes('Steer right (L'))stages.add('enter')
      if(hint.includes('Steer left (J'))stages.add('straighten')
      if(hint.includes('Brake to a stop (O'))stages.add('brake')
      if(hint.includes('(P')){
        if(!hint.includes('(O') || Number(el('speed').textContent)!==0)throw Error('Premature Park '+hint)
        stages.add('park')
      }
      queue.push(hint)
      const action=queue.length>2?queue.shift():''
      if(action.includes('(Y'))throw Error('Missed entrance '+action)
      for(const letter of Object.values(keys))key('Key'+letter,action.includes('('+letter))
      window.advance(6)
      if(i%20===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    }
    for(const code of held)key(code,false)
    if(gl.isContextLost() || el('review').hidden)throw Error('Incomplete rest stop '+queue)
    return [...stages]
  },keys)
  assert.deepEqual(seen,['signal','approach','enter','straighten','brake','park'])
  assert.equal(await text('feedback-title'),'You stopped to rest',await text('rule-events'))
  assert.equal(await by('rule-events').locator('li').count(),0)
  async function moments(swedish=false){
    const ticks=[]
    for(const prefix of ['cue','signal-','rest-edge-','rest-area','stop-','parked']){
      const row=by('junction-guide').locator('button[data-moment^="'+prefix+'"]')
      assert.equal(await row.count(),1,prefix)
      await row.evaluate(node=>{node.click();window.advance()})
      const tick=Number(await by('timeline').inputValue())
      assert.ok(tick>(ticks.at(-1)??0),prefix)
      const reading=await text('shared-reading')
      if(prefix==='rest-edge-'){
        assert.match(await row.textContent(),swedish?/Bilens mitt/:/Centre of the car/)
        assert.match(reading,swedish?/inte helt/:/Car not fully/)
        assert.match(reading,swedish?/Höger blinkers var på/:/Right indicator on before/)
      }
      if(prefix==='rest-area')assert.match(reading,swedish?/Hela bilen/:/Whole car/)
      if(prefix==='stop-')assert.match(reading,/ · D/)
      if(prefix==='parked')assert.match(reading,/ · P/)
      ticks.push(tick)
    }
    return ticks
  }
  await click('review')
  const live=await moments()
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.deepEqual(await moments(true),live)
  return {seen,live}
}
