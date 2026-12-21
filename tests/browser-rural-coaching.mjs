import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function ruralCoaching(page,base) {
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
      const keys={signalLeft:'N',signalRight:'O',lookLeft:'M',lookRight:'Y',gas:'U',brake:'P'}
      for (const [action,key] of Object.entries(keys)) await by('binding-'+action).selectOption('Key'+key)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function start(side) {
    await by('exercise').selectOption('koivula-rural-'+side)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  await settings('serious',true)
  await start('right')
  for(const level of ['serious','off','all']) {
    if(level!=='serious') {
      await click('primary')
      await settings(level)
      await click('primary')
      await page.evaluate(()=>window.advance(2))
    }
    const cue=await text('description')
    assert.equal(await by('road-caption').locator('.caption-text').textContent(),cue)
    if(level!=='all')assert.equal(cue,'Turn right onto Harjuntie.')
  }
  const drives=[]
  for(const side of ['right','left']){
    if(side==='left')await start(side)
    // Read only the visible directions at 10 Hz. Act two samples later.
    const result=await page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const pending=[],held=new Set(),used=new Set(),seen=new Set()
      let peak=0
      function key(code,on) {
        if(held.has(code)===on)return
        if(on){held.add(code);used.add(code)}
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      for(let i=0;i<600 && el('review').hidden;i++){
        const hint=el('description').textContent
        const caption=el('road-caption')
        if(caption.hidden||caption.querySelector('.caption-text').textContent!==hint)throw Error('Missing caption '+hint)
        if(hint.includes('from the left'))seen.add('near')
        if(hint.includes('from the right'))seen.add('far')
        if(hint.includes('Turn smoothly'))seen.add('turn')
        if(hint.includes('m remaining'))seen.add('joined')
        pending.push(hint)
        const instruction=pending.length>2 ? pending.shift() : ''
        for(const letter of ['O','N','M','Y','U','P','A','D'])key('Key'+letter,instruction.includes('('+letter))
        window.advance(6)
        peak=Math.max(peak,Number(el('speed').textContent))
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(el('review').hidden)throw Error('Timed out '+pending)
      return {peak,seen:[...seen],used:[...used]}
    })
    assert.equal(await text('feedback-title'),'Safe entry onto the main road',side+' '+JSON.stringify(result))
    assert.equal(await by('rule-events').locator('li').count(),0)
    assert.deepEqual(result.seen,side==='right'?['near','turn','joined']:['near','far','turn','joined'])
    assert.deepEqual(result.used.slice(0,4),[side==='right'?'KeyO':'KeyN','KeyM','KeyY','KeyU'])
    assert.ok(result.used.includes(side==='right'?'KeyD':'KeyA'))
    assert.ok(result.peak>=73 && result.peak<=80)
    drives.push(result)
  }
  async function moments(){
    const at=label=>seek(label,new RegExp(label))
    const near=await at('Car from the left cleared the junction')
    const far=await at('Car from the right cleared the junction')
    const left=await at('Looking left'),right=await at('Looking right')
    const entry=await at('Entered Harjuntie'),turn=await at('Turn completed')
    assert.ok(near<far && far<left && left<right && right<entry && entry<turn)
    return {near,far,left,right,entry,turn}
  }
  await click('review')
  const live=await moments()
  await click('primary')
  await savedReplay()
  assert.deepEqual(await moments(),live)
  return {drives,live}
}
