import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function crossingCoaching(page,base) {
  const {by,text,ready,click,language,savedReplay,reload}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  async function settings(level,remap=false){
    await click('open-settings')
    await by('settings-language').selectOption('en')
    if(remap)await by('graphics-quality').selectOption('low')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    if(remap){
      await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
      await by('binding-gas').selectOption('KeyM')
      await by('binding-brake').selectOption('KeyP')
    }
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function start(id){
    await by('exercise').selectOption('koivula-'+id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  await settings('all',true)
  async function drive(id){
    await start(id)
    const van=id==='stopped-at-crossing'
    const result=await page.evaluate(van=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const strip=el('road-caption'),action=strip.querySelector('.drive-action')
      const held=new Set(),pending=[]
      function key(code,on){
        if(held.has(code)===on)return
        if(on)held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      let braked=false,stopped=false,clear=false,check=''
      for(let i=0;i<350 && el('review').hidden;i++){
        const cue=action.textContent,desc=el('description').textContent
        if(!cue || strip.hidden || !desc.startsWith(cue))throw Error('Missing controls '+desc)
        if(cue.includes('(P)'))braked=true
        if(braked && el('speed').textContent==='0')stopped=true
        if(van){
          if(desc.includes('on the far pavement'))clear=true
          if(cue.includes('(M)') && !clear)throw Error('Premature restart '+desc)
        }else{
          if(/is crossing|is approaching|far pavement/.test(desc))throw Error('Revealed pedestrian '+desc)
          if(cue.includes('only when it is clear') && i<120){
            if(check && check!==desc)throw Error('Prompt changed during observation '+desc)
            check=desc
          }
        }
        // Sample every 100 ms and respond after 400 ms. At dusk the observer
        // independently waits until 12 s before choosing to proceed.
        pending.push(cue)
        const delayed=pending.length>4 ? pending.shift() : ''
        const wait=!van && delayed.includes('only when it is clear') && i<120
        key('KeyP',wait || delayed.includes('(P)'))
        key('KeyM',!wait && delayed.includes('(M)'))
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(gl.isContextLost() || el('review').hidden)throw Error('Unfinished '+pending)
      return {stopped,clear,check}
    },van)
    assert.ok(result.stopped && (van ? result.clear : result.check.includes('(M)')),JSON.stringify(result))
    assert.equal(await text('feedback-title'),'Pedestrian crossing passed safely')
    assert.equal(await by('rule-events').locator('li').count(),0)
    await click('review')
  }
  async function moments(van){
    const ticks=[]
    for(const key of van?['brake','stopped','pavement','passed','entry']:['brake','approachStop','pavement','entry']){
      const row=by('junction-guide').locator('button[data-moment="'+key+'"]')
      assert.equal(await row.count(),1,key)
      await row.evaluate(node=>{node.click();window.advance()})
      const tick=Number(await by('timeline').inputValue())
      assert.ok(tick>(ticks.at(-1)??0),key+' '+ticks+' '+tick)
      ticks.push(tick)
      if(key==='approachStop' || key==='stopped'){
        assert.equal(await by('observations').locator('option[value="'+tick+'"]').count(),1,key+' '+tick)
        await by('junction-guide').locator('button[data-moment="brake"]').evaluate(node=>{node.click();window.advance()})
        assert.equal(await by('timeline').inputValue(),String(ticks[0]))
        await by('observations').selectOption(String(tick))
        await page.evaluate(()=>window.advance())
        assert.equal(await by('timeline').inputValue(),String(tick))
        if(!van)assert.match(await text('timestamp'),/Stopped before the crossing|Stopp före övergångsstället/)
        assert.equal(await text('speed'),'0')
      }
    }
    return ticks
  }
  await drive('pedestrian-dusk')
  const dusk=await moments(false)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.deepEqual(await moments(false),dusk)
  assert.match(await text('observations'),/Stopp före övergångsstället/)
  await reload()
  await language('en')
  await page.setViewportSize({width:390,height:844})
  await drive('stopped-at-crossing')
  const van=await moments(true)
  await click('primary')
  await reload()
  for(const level of ['serious','off']){
    await settings(level)
    await start('pedestrian-dusk')
    await page.evaluate(()=>{for(let i=0;i<64;i++)window.advance(6)})
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    assert.doesNotMatch(await text('description'),/\(P\)|\(M\)/)
    await click('primary')
    await click('leave')
  }
  return {dusk,van}
}
