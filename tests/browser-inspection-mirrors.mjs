import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function inspectionMirrors(page,base) {
  const {by,click,text,ready,language,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const random=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===1 ? a.fill(4) : random(a)
  })
  const act=name=>page.locator('[data-cabin="'+name+'"]').evaluate(node=>{node.click();window.advance()})
  const moment=key=>page.locator('#junction-guide [data-moment="'+key+'"]')
  const jump=async key=>{
    await moment(key).evaluate(node=>{node.click();window.advance()})
    assert.equal(await moment(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  const look=async key=>{
    await page.keyboard.down(key)
    await page.evaluate(()=>window.advance())
    await page.keyboard.up(key)
  }
  const open=async id=>{
    await page.goto(base)
    await ready()
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
    await act('door')
    await act('belt')
    await act('seat-low')
    await look('1')
    await act('seat-high')
    await look('2')
  }
  await open('course-inspection')
  await act('finish')
  const items='vasen sivupeili, oikea sivupeili'
  assert.equal(await text('feedback-body'),'Tarkastuksesta puuttui · '+items)
  assert.ok((await text('improvement')).includes(items))
  await click('review')
  const seat=await jump('seat')
  assert.match(await text('junction-phase'),/Istuinkorkeus muuttui/)
  assert.equal(await by('show-paths').isVisible(),false)
  assert.equal(await by('junction-paths').isVisible(),false)
  assert.equal(await text('camera'),'Vaihda yläkuvaan')
  await click('camera')
  assert.equal(await text('camera'),'Vaihda ohjaamoon')
  await click('primary')
  await language('en')
  await savedReplay()
  assert.equal(await text('camera'),'Switch to overhead view')
  assert.equal(await text('feedback-body'),'Checks missed · left side mirror, right side mirror')
  assert.match(await text('improvement'),/left side mirror, right side mirror/)
  assert.match(await moment('mirror-left').textContent(),/Before seat adjustment/)
  assert.equal(await jump('mirror-left'),seat-1)
  assert.match(await text('shared-reading'),/1\/3/)
  assert.equal(await jump('seat'),seat)
  assert.match(await text('shared-reading'),/0\/3/)
  assert.equal(await jump('mirror-center'),seat+1)
  assert.equal(await moment('mirror-right').evaluate(node=>node.tagName),'SPAN')
  assert.match(await moment('mirror-right').textContent(),/Missing/)
  if(process.env.ROUTE_SCREENSHOTS){
    await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'center'}))
    await page.screenshot({path:'output/inspection-guide.png'})
  }
  assert.equal(await jump('finish'),Number(await by('timeline').getAttribute('max')))
  await open('course-technical-inspection')
  await look('3')
  for(let i=0;i<4;i++){
    await act('inspect-component')
    await act(i===0?'hold-component':'approve-component')
  }
  await act('finish')
  assert.match(await text('feedback-body'),/left side mirror/)
  assert.doesNotMatch(await text('improvement'),/right side mirror/)
  await language('sv')
  await savedReplay()
  assert.match(await text('feedback-body'),/vänster sidospegel/)
  assert.match(await text('improvement'),/vänster sidospegel/)
  assert.doesNotMatch(await text('improvement'),/höger sidospegel/)
  assert.equal(await jump('seat'),seat)
  assert.match(await moment('mirror-left').textContent(),/Före sätesjusteringen/)
  assert.match(await text('observations'),/Kontrollera speglarna igen/)
  assert.equal(await by('inspection-preview').isVisible(),false)
  const observed=await jump('reading-0')
  assert.match(await text('technical-reading'),/bula/)
  assert.equal(await jump('decision-0'),observed+1)
  assert.match(await text('technical-topic'),/^Däck/)
  assert.match(await text('junction-phase'),/Låt byta/)
  assert.equal(await page.locator('#viewport #inspection-preview figcaption').textContent(),'Däck')
  assert.equal(await by('inspection-preview').isVisible(),true)
  if(process.env.ROUTE_SCREENSHOTS){
    await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
    await page.screenshot({path:'output/technical-guide.png'})
  }
  await click('camera')
  assert.equal(await by('inspection-preview').isVisible(),false)
  await click('camera')
  assert.equal(await by('inspection-preview').isVisible(),true)
  await page.setViewportSize({width:390,height:844})
  await page.locator('#junction-guide #inspection-preview').waitFor()
  await jump('reading-2')
  assert.equal(await page.locator('#inspection-preview figcaption').textContent(),'Kylvätska')
  if(process.env.ROUTE_SCREENSHOTS){
    await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
    await page.screenshot({path:'output/technical-compact.png'})
  }
  await jump('seat')
  assert.equal(await by('inspection-preview').isVisible(),false)
  return {afterSeatChange:2,technical:1}
}
