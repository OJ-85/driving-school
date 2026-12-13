import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function pedestrianGuide(page,base) {
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  const moment=key=>by('junction-guide').locator('[data-moment="'+key+'"]')
  const path=id=>by(id).getAttribute('d')
  async function jump(key) {
    await moment(key).evaluate(node=>{node.click();window.advance()})
    assert.equal(await moment(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function shot(key) {
    if(process.env.CROSSING_SCREENSHOTS) {
      await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'end'}))
      await page.screenshot({path:'output/crossing-'+key+'.png'})
    }
  }
  async function drive(id,brakeStart=0,go=0) {
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(({brakeStart,go})=>{
      const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      window.advance()
      for(let i=0;i<165 && document.getElementById('review').hidden;i++){
        if(i===4) key('ArrowRight',true)
        if(i===7) key('ArrowRight',false)
        if(i===brakeStart && i<go) key('ArrowDown',true)
        if(i===go) {key('ArrowDown',false);key('ArrowUp',true)}
        window.advance(8)
      }
      key('ArrowUp',false)
    },{brakeStart,go})
    assert.ok(await by('review').isVisible())
    assert.ok(await by('junction-paths').isHidden())
    await click('review')
    await page.evaluate(()=>window.advance())
    assert.ok(await by('junction-paths').isVisible())
    assert.equal(await by('street-routes').getAttribute('display'),'none')
    assert.ok(await by('junction-checks').isHidden())
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await drive('koivula-stopped-at-crossing',40,65)
  await page.setViewportSize({width:1320,height:840})
  const blocked=await jump('blocked')
  assert.ok(await path('sight-end'))
  assert.ok(await path('van-front'))
  assert.ok(await path('pedestrian-path'))
  assert.match(await text('junction-caption'),/van blocks/)
  const startX=Number(await by('pedestrian-position').getAttribute('cx'))
  const look=await jump('lookRight')
  assert.match(await text('junction-phase'),/van hides/)
  // The WebGL canvas and diagram must fill the same rectangle even during a resize.
  const alignment=await by('junction-paths').locator('svg').evaluate(svg=>{
    const box=svg.viewBox.baseVal
    const canvas=document.querySelector('canvas').getBoundingClientRect()
    const matrix=svg.getScreenCTM()
    const top=new DOMPoint(box.x,box.y).matrixTransform(matrix)
    const bottom=new DOMPoint(box.x+box.width,box.y+box.height).matrixTransform(matrix)
    return Math.max(Math.abs(top.x-canvas.left),Math.abs(top.y-canvas.top),
      Math.abs(bottom.x-canvas.right),Math.abs(bottom.y-canvas.bottom))
  })
  assert.ok(alignment<1,'Overhead diagram offset in pixels: '+alignment)
  await shot('blocked')
  const visible=await jump('visible')
  assert.equal(await path('sight-end'),'')
  assert.ok(await path('pedestrian-sight'))
  assert.ok(Number(await by('pedestrian-position').getAttribute('cx'))<startX)
  const stopped=await jump('stopped')
  await shot('stopped')
  assert.match(await text('junction-phase'),/stopped beside/)
  assert.equal(await moment('pass').count(),0)
  assert.ok(blocked<look && look<visible && visible<stopped && stopped<await jump('passed'))
  await click('camera')
  assert.equal(await jump('blocked'),blocked)
  assert.ok(await by('junction-paths').isHidden())
  await click('camera')
  await click('show-paths')
  await jump('entry')
  assert.ok(await by('junction-paths').isHidden())
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.match(await text('junction-guide-title'),/skåpbilen/)
  assert.equal(await jump('stopped'),stopped)
  assert.equal(await jump('blocked'),blocked)
  assert.equal(await by('observations').locator('option').filter({hasText:'Skåpbilen skymmer'}).getAttribute('value'),String(blocked))

  await reload()
  await page.setViewportSize({width:390,height:844})
  await language('fi')
  await drive('koivula-stopped-at-crossing')
  assert.equal(await moment('stopped').count(),0)
  const pass=await jump('pass')
  assert.match(await text('junction-phase'),/Pysähdy/)
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  await shot('mobile')
  await reload()
  await drive('koivula-running-child',0,65)
  const brake=await jump('brake')
  const run=await jump('run')
  assert.ok(brake<run && run<await jump('kerb'))
  assert.equal(await path('van-front'),'')
  assert.equal(await path('pedestrian-sight'),'')
  assert.equal(await by('observations').locator('option').filter({hasText:'Lapsi lähti juoksemaan'}).getAttribute('value'),String(run))
  await reload()
  await drive('koivula-pedestrian')
  const contact=await jump('contact')
  await click('jump')
  assert.equal(Number(await by('timeline').inputValue()),contact)
  return {blocked,visible,stopped,pass,brake,run,contact}
}
