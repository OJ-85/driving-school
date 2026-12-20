import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'

export default async function schoolCoaching(page,base) {
  const {by,text,ready,click}=await replayBrowser(page)
  async function settings(language,level,remap=false) {
    await click('open-settings')
    await by('settings-language').selectOption(language)
    await page.locator('summary[data-media-text="instructor"]').evaluate(node=>{if(!node.parentElement.open) node.click()})
    await by('instructor-level').selectOption(level)
    if(remap) {
      await page.locator('#keyboard-panel summary').evaluate(node=>{if(!node.parentElement.open) node.click()})
      await by('binding-brake').selectOption('Space')
    }
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  async function check(pattern) {
    const prompt=await text('description')
    assert.match(prompt,pattern)
    assert.ok(await by('road-caption').isVisible())
    assert.equal(await by('road-caption').locator('.caption-text').textContent(),prompt)
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await settings('en','all',true)
  await by('exercise').selectOption('koivula-school-zone')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await page.evaluate(()=>window.advance(3))
  await check(/^Ease off.*30 km\/h.*Sign in 27 m/)
  await page.evaluate(()=>{for(let i=0;i<10;i++) window.advance(8)})
  await check(/^Brake \(Space.*30 km\/h/)
  for(const [language,level,pattern] of [
    ['en','serious',/^Drive past the school gate on Koulukatu\.$/],
    ['fi','off',/^Aja Koulukatua koulun portin ohi\.$/],
    ['fi','all',/^Jarruta \(Välilyönti.*30 km\/h/],
    ['sv','all',/^Bromsa \(Mellanslag.*30 km\/h/],
    ['en','all',/^Brake \(Space.*30 km\/h/],
  ]) {
    await click('primary')
    await settings(language,level)
    await click('primary')
    await page.evaluate(()=>window.advance(3))
    await check(pattern)
  }

  // Drive from the visible instructions. Check the road caption and the
  // separate posted limit all the way through both sides of the gate.
  const seen=await page.evaluate(()=>{
    const el=id=>document.getElementById(id)
    const gl=document.querySelector('canvas').getContext('webgl2')
    const held=new Set(), stages=new Set()
    const key=(code,down)=>{
      if(held.has(code)===down) return
      if(down) held.add(code)
      else held.delete(code)
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
    }
    for(let i=0;i<1500 && el('review').hidden;i+=3) {
      const hint=el('description').textContent
      const brake=hint.startsWith('Brake (Space')
      const limit=Number(el('speed-limit').textContent)
      const target=hint.includes('Exercise target at most 20 km/h')
      if(target && limit!==30) throw Error('Exercise target replaced posted limit')
      if(hint.includes('Children passed') && (target || limit!==30)) throw Error('Limit changed too early')
      const stage=brake?(target?'brake at gate':'brake for sign'):
        hint.includes('Distance until clear')?'passing':
        hint.includes('Children passed')?'passed':
        hint.includes('Speed limit 40')?'exit':null
      if(stage && !stages.has(stage)) {
        const strip=el('road-caption')
        if(strip.hidden || strip.querySelector('.caption-text').textContent!==hint ||
          strip.scrollWidth>strip.clientWidth+1 || strip.scrollHeight>strip.clientHeight+1) throw Error('Missing or clipped caption: '+hint)
        stages.add(stage)
      }
      key('Space',brake)
      key('ArrowUp',!brake && Number(el('speed').textContent)<(target?17:26))
      window.advance(3)
      if(i%90===0) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    }
    for(const code of held) key(code,false)
    if(el('review').hidden) throw Error('Did not finish the school exercise')
    return [...stages]
  })
  assert.deepEqual(seen,['brake for sign','brake at gate','passing','passed','exit'])
  assert.match(await text('feedback-title'),/You passed the school safely/)
  await click('review')
  await page.evaluate(()=>window.advance())
  const presses=page.locator('#junction-guide button[data-moment^="brake-"]')
  assert.equal(await presses.count(),2)
  await presses.last().evaluate(node=>node.click())
  await page.evaluate(()=>window.advance())
  assert.match(await text('shared-reading'),/Last brake press.*before the zone/)
  return {levels:3,languages:3,remappedBrake:true,seen,brakePresses:2}
}
