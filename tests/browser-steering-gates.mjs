import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function steeringGates(page,base) {
  const {by,text,click,language,ready,savedReplay,reload,seek}=await replayBrowser(page)
  await page.setViewportSize({width:1100,height:840})
  await page.goto(base)
  await ready()
  await language('en')
  const marker=key=>by('junction-guide').locator('[data-moment="'+key+'"]')
  async function jump(key) {
    await marker(key).evaluate(node=>node.click())
    await page.evaluate(()=>window.advance())
    assert.equal(await marker(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function drive(mode) {
    await by('exercise').selectOption('course-steering')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(mode=>{
      const get=id=>document.getElementById(id)
      const held=new Set()
      function key(code,on) {
        if(held.has(code)===on) return
        if(on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      key('ArrowDown',true)
      key('Digit8',true)
      window.advance()
      key('Digit8',false)
      for(let n=0;n<180 && get('review').hidden;n++) {
        const cue=get('description').textContent
        const stop=/\b[01] m to the centre/.test(cue)
        const follow=mode==='clean' || (mode==='miss' && cue.includes('to gate 1'))
        key('KeyA',follow && cue.includes('(A)'))
        key('KeyD',follow && cue.includes('(D)'))
        key('ArrowDown',stop)
        key('ArrowUp',!stop && Number(get('speed').textContent)<9)
        window.advance(8)
      }
      for(const code of held) key(code,false)
      if(get('review').hidden) throw Error('Unfinished steering drive. '+get('description').textContent)
    },mode)
  }
  await drive('clean')
  assert.equal(await text('rule-events'),'')
  await click('review')
  const first=await jump('gate-1'),second=await jump('gate-2'),target=await jump('target')
  assert.ok(first<second && second<target)
  assert.equal(await seek('Passed gate 2',/Passed gate 2/),second)
  assert.equal(await text('camera'),'Switch to driver view')
  assert.match(await text('shared-reading'),/^Nearest cone · /)
  assert.equal(await by('manoeuvre-routes').getAttribute('display'),'inline')
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/steering-gates.png'})
  await reload()
  await drive('miss')
  assert.match(await text('feedback-body'),/Gate 2 · Cone gate missed/)
  assert.match(await text('feedback-tip'),/to the right/)
  await click('review')
  assert.equal(await marker('gate-2').count(),0)
  const missed=await jump('fault')
  assert.equal(missed,Number(await by('timeline').getAttribute('max')))
  assert.match(await text('junction-phase'),/to the right/)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await jump('fault'),missed)
  assert.match(await text('junction-phase'),/åt höger/)
  assert.match(await text('rule-events'),/Port 2/)
  await language('en')
  await reload()
  await drive('straight')
  assert.match(await text('feedback-body'),/Gate 1 · right cone · Cone contact/)
  await click('review')
  const contact=await jump('fault')
  assert.equal(await marker('gate-1').count(),0)
  assert.equal(await text('shared-reading'),'Cone contact')
  assert.equal(await by('junction-moments').locator('button').count(),1)
  return {first,second,target,missed,contact}
}
