import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function signedJunctions(page,base) {
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  const moment=key=>by('junction-guide').locator('[data-moment="'+key+'"]')
  const path=id=>by(id).getAttribute('d')
  async function jump(key) {
    await moment(key).evaluate(node=>{node.click();window.advance()})
    assert.equal(await moment(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function screenshot(name) {
    if(process.env.JUNCTION_SCREENSHOTS || process.env.ROUTE_SCREENSHOTS) {
      await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'end'}))
      await page.screenshot({path:'output/signed-'+name+'.png'})
    }
  }
  async function drive(id,stop=false) {
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(stop=>{
      window.advance()
      const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      key('ArrowLeft',true)
      key('ArrowUp',!stop)
      for(let i=0;i<180 && document.getElementById('review').hidden;i++) {
        if(i===3) {key('ArrowLeft',false);key('ArrowRight',true)}
        if(i===6) key('ArrowRight',false)
        if(stop && i===45) key('ArrowDown',true)
        if(stop && i===90) {key('ArrowDown',false);key('ArrowUp',true)}
        window.advance(8)
      }
      key('ArrowUp',false)
    },stop)
    assert.ok(await by('review').isVisible())
    await click('review')
    await page.evaluate(()=>window.advance())
    assert.ok(await by('junction-paths').isVisible())
  }

  await page.setViewportSize({width:1320,height:840})
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await drive('koivula-yield')
  await jump('left')
  assert.match(await text('junction-guide-title'),/both sides/)
  assert.match(await text('junction-phase'),/both directions/)
  assert.ok(await path('left-path'))
  assert.ok(await path('other-path'))
  assert.equal(await path('stop-line'),'')
  assert.match(await moment('collision').textContent(),/from the left/)
  await jump('entry')
  assert.match(await text('shared-reading'),/Car from the left.*Gap/)
  assert.match(await path('junction-gaps'),/^M.+ L/)
  await screenshot('yield')
  const impact=await jump('collision')
  assert.match(await text('junction-phase'),/which direction/)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.match(await moment('collision').textContent(),/från vänster/)
  assert.equal(await jump('collision'),impact)
  await reload()
  await drive('koivula-rain-yield')
  const brake=await jump('braking')
  assert.match(await moment('braking').textContent(),/från vänster/)
  assert.match(await text('junction-phase'),/Bilen från vänster/)
  assert.ok(brake<await jump('collision'))

  await reload()
  await language('fi')
  await drive('koivula-stop',true)
  const braking=await jump('own-brake')
  assert.match(await path('junction-brake'),/^M.+ L/)
  const stopped=await jump('stopped')
  assert.ok(braking<stopped)
  assert.match(await text('shared-reading'),/Oma auto · 0 km\/h.*\sViivalle/)
  assert.match(await path('junction-ruler'),/^M.+ V/)
  assert.ok(await path('stop-line'))
  assert.equal(await moment('missedStop').count(),0)
  assert.match(await text('junction-phase'),/pysähtyi kokonaan/)
  await screenshot('stop')
  assert.ok(stopped<await jump('entry'))
  await reload()
  await language('en')
  await page.setViewportSize({width:390,height:844})
  await drive('koivula-stop')
  assert.equal(await moment('stopped').count(),0)
  const missed=await jump('missedStop')
  assert.match(await text('shared-reading'),/Past stop line/)
  assert.match(await text('junction-phase'),/without stopping/)
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  assert.ok(missed<await jump('entry'))

  await reload()
  await drive('koivula-snowbank-yield')
  const blocked=await jump('blocked')
  assert.equal(await path('stop-line'),'')
  assert.match(await moment('left').textContent(),/View blocked/)
  assert.match(await text('junction-caption'),/Snowbank/)
  assert.ok(await path('junction-gaze'))
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  await page.setViewportSize({width:1320,height:840})
  await jump('blocked')
  await screenshot('bank')
  const visible=await jump('visible')
  assert.match(await text('junction-phase'),/see past/)
  assert.ok(blocked<visible && visible<await jump('entry'))
  return {impact,brake,stopped,missed,blocked,visible}
}
