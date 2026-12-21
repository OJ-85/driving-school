import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function busCoaching(page,base) {
  const {by,text,ready,click,savedReplay}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  async function settings(language,level,remap=false) {
    await click('open-settings')
    await by('settings-language').selectOption(language)
    await page.locator('summary[data-media-text="instructor"]').evaluate(node=>{if(!node.parentElement.open) node.click()})
    await by('instructor-level').selectOption(level)
    if(remap) {
      await page.locator('#keyboard-panel summary').evaluate(node=>{if(!node.parentElement.open) node.click()})
      await by('binding-brake').selectOption('KeyP')
      await by('binding-gas').selectOption('KeyM')
    }
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  async function start(id) {
    await by('exercise').selectOption('koivula-bus-'+id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  async function drive() {
    const seen=await page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const held=new Set(), stages=new Set()
      function key(code,on) {
        if(held.has(code)===on) return
        if(on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      for(let i=0;i<350 && el('review').hidden;i++) {
        const cue=el('description').textContent
        const go=cue.startsWith('Accelerate gently'),brake=cue.startsWith('Brake') || cue.startsWith('Keep the brake')
        if(go && !cue.includes('(M') || brake && !cue.includes('(P')) throw Error('Wrong pedal binding: '+cue)
        const stage=brake?'brake':go?'accelerate':cue.includes('alongside')?'alongside':cue.includes('signalling right')?'arrival':
          cue.includes('continues along Torikatu')?'route':cue.includes('is at the stop')?'boarding':null
        if(stage && !stages.has(stage)) {
          const strip=el('road-caption')
          if(strip.hidden || strip.querySelector('.caption-text').textContent!==cue ||
            strip.scrollHeight>strip.clientHeight+1 || strip.scrollWidth>strip.clientWidth+1) throw Error('Missing or clipped caption: '+cue)
          stages.add(stage)
        }
        key('KeyP',brake)
        key('KeyM',go)
        window.advance(6)
        if(i%24===0) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held) key(code,false)
      if(el('review').hidden) throw Error('Drive timed out: '+el('description').textContent)
      return [...stages]
    })
    assert.equal(await text('feedback-title'),'Bus stop passed safely')
    return seen
  }
  await settings('en','all',true)
  await start('arrival')
  const arrival=await drive()
  assert.deepEqual(arrival,['arrival','accelerate','boarding','alongside'])
  await start('departure')
  await page.evaluate(()=>{for(let i=0;i<14;i++)window.advance(8)})
  for(const [language,level,pattern] of [
    ['en','serious',/^Continue straight along Torikatu\. Left indicator/],
    ['fi','off',/^Jatka Torikatua suoraan\. Vasen vilkku/],
    ['fi','all',/^Jarruta \(P.*vasenta vilkkua/],
    ['sv','all',/^Bromsa \(P.*blinkar vänster/],
    ['en','all',/^Brake \(P.*signalling left/],
  ]) {
    await click('primary')
    await settings(language,level)
    await click('primary')
    await page.evaluate(()=>window.advance(2))
    const cue=await text('description')
    assert.match(cue,pattern)
    if(level!=='all') assert.doesNotMatch(cue,/\(|Brake|Jarruta/)
    assert.equal(await by('road-caption').locator('.caption-text').textContent(),cue)
  }
  const departure=await drive()
  assert.deepEqual(departure,['brake','accelerate','route'])
  async function reaction() {
    const jump=async key=>{
      const button=by('junction-guide').locator('[data-moment^="'+key+'"]')
      assert.equal(await button.count(),1,key)
      await button.evaluate(node=>{node.click();window.advance()})
      return Number(await by('timeline').inputValue())
    }
    const signal=await jump('signal'),brake=await jump('brake-')
    assert.ok(brake>signal)
    assert.ok((await text('shared-reading')).includes('From signal to braking · '+Number(((brake-signal)/60).toFixed(2))+' s'))
    return {signal,brake}
  }
  await click('review')
  await page.evaluate(()=>window.advance())
  const live=await reaction()
  await click('primary')
  await savedReplay()
  assert.deepEqual(await reaction(),live)
  return {arrival,departure,live,levels:3,languages:3}
}
