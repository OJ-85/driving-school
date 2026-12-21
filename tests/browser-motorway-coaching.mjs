import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'
import motorway from '../src/content/motorway.json' with {type:'json'}

export default async function motorwayCoaching(page,base) {
  const {by,text,ready,click,savedReplay,language}=await replayBrowser(page)
  const keys={gas:'M',brake:'P',signalLeft:'N',signalRight:'T','mirror-left':'Y','shoulder-left':'O',
    'mirror-right':'U','shoulder-right':'V',steerLeft:'J',steerRight:'L'}
  await page.goto(base+'?seed=fixed')
  await ready()
  async function settings(level,remap=false) {
    await click('open-settings')
    await by('settings-language').selectOption('en')
    if(remap)await by('graphics-quality').selectOption('low')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(remap) {
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      for(const [action,key] of Object.entries(keys)) await by('binding-'+action).selectOption('Key'+key)
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function start(name) {
    await by('exercise').selectOption(motorway.scenarios[name].id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  await settings('serious',true)
  await start('koivula')
  for(const level of ['serious','off']) {
    assert.equal(await text('description'),'Taking the Koivula motorway exit')
    await click('primary')
    await settings(level==='serious'?'off':'all')
    await click('primary')
    await page.evaluate(()=>window.advance(2))
  }
  const drives=[]
  for(const name of ['koivula','summer','winter']) {
    if(name!=='koivula')await start(name)
    // Only read the visible cues. Sample every 100 ms and apply the control
    // requested two samples ago. Treat a repeated signal as a held key.
    const result=await page.evaluate(keys=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const held=new Set(),pending=[],seen=new Set(),limits=new Set()
      function key(code,on) {
        if(held.has(code)===on)return
        if(on)held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      let peak=0
      for(let i=0;i<680 && el('review').hidden;i++) {
        const hint=el('description').textContent
        const caption=el('road-caption')
        if(!caption.hidden && caption.querySelector('.caption-text').textContent!==hint)throw Error('Stale caption '+hint)
        for(const phrase of ['Let the car behind pass','Car alongside','Wait for the gap ahead','until the exit lane opens','Cancel the indicator'])
          if(hint.includes(phrase))seen.add(phrase)
        if(hint.includes('variable sign shows 80') && el('speed-limit').textContent==='100')seen.add('preview')
        limits.add(Number(el('speed-limit').textContent))
        peak=Math.max(peak,Number(el('speed').textContent))
        pending.push(hint)
        const cue=pending.length>2 ? pending.shift() : ''
        for(const [action,letter] of Object.entries(keys)) {
          const on=cue.includes('('+letter+')')
          if(on)seen.add(action)
          key('Key'+letter,on)
        }
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(gl.isContextLost() || el('review').hidden)throw Error('Unfinished drive '+pending)
      return {peak,seen:[...seen],limits:[...limits]}
    },keys)
    const details=name+' '+JSON.stringify(result)+' '+await text('rule-events')
    assert.equal(await text('feedback-title'),'Safe exit onto the Koivula ramp',details)
    assert.equal(await by('rule-events').locator('li').count(),0,details)
    for(const action of [...Object.keys(keys),'Let the car behind pass','Car alongside','Wait for the gap ahead','until the exit lane opens','Cancel the indicator'])
      assert.ok(result.seen.includes(action),action+' '+details)
    assert.deepEqual(result.limits,name==='winter'?[100,80,60]:[motorway.scenarios[name].limit,60])
    assert.equal(result.seen.includes('preview'),name==='winter')
    drives.push([name,result.peak])
  }
  async function moments() {
    const ticks=[]
    for(const prefix of ['mirror-left-','shoulder-left-','merging-','merged','ahead-80','limit-80','board',
      'mirror-right-','shoulder-right-','leaving-','exit','limit-60']) {
      const row=by('junction-guide').locator('button[data-moment^="'+prefix+'"]')
      assert.equal(await row.count(),1,prefix)
      await row.evaluate(node=>{node.click();window.advance()})
      const tick=Number(await by('timeline').inputValue())
      assert.ok(tick>(ticks.at(-1)??0),prefix+' '+ticks+' '+tick)
      ticks.push(tick)
    }
    return ticks
  }
  await click('review')
  const live=await moments()
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.deepEqual(await moments(),live)
  return {drives,live}
}
