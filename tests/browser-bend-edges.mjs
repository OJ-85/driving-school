import assert from 'node:assert/strict'
import {replayBrowser,resizeOverhead} from './replay-browser.mjs'

export default async function bendEdges(page,base) {
  const {by,text,click,ready,language,savedReplay,reload}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  const moment=key=>by('junction-moments').locator('[data-moment="'+key+'"]')
  const advance=()=>page.evaluate(()=>window.advance())
  async function jump(key) {
    await moment(key).press('Enter')
    await advance()
    assert.equal(await moment(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function visibleContact(width,height) {
    await resizeOverhead(page,width,height)
    const result=await by('risk-contact').evaluate(marker=>{
      const rect=marker.getBoundingClientRect()
      const svg=marker.ownerSVGElement.getBoundingClientRect()
      const label=document.getElementById('junction-caption').getBoundingClientRect()
      const panel=document.getElementById('drive-panel')
      return {within:rect.width>0 && rect.left>=svg.left && rect.right<=svg.right &&
        rect.top>=svg.top && rect.bottom<=svg.bottom,below:rect.top>label.bottom,
        fits:panel.scrollWidth<=panel.clientWidth}
    })
    assert.deepEqual(result,{within:true,below:true,fits:true})
  }
  await by('exercise').selectOption('course-corner-dry')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await advance()
  await page.keyboard.down('d')
  await page.evaluate(()=>{
    for(let i=0;i<60 && document.getElementById('review').hidden;i++) window.advance(6)
  })
  await page.keyboard.up('d')
  await by('review').waitFor({timeout:5000})
  assert.equal(await text('feedback-body'),'Approach straight · Right edge line')
  assert.match(await text('feedback-tip'),/centred on the approach straight/)
  await click('review')
  await advance()
  assert.equal(await moment('entry').count(),0)
  assert.equal(await moment('finish').count(),0)
  assert.equal(await jump('steer'),1)
  assert.equal(await by('risk-contact').getAttribute('display'),'none')
  assert.match(await by('risk-trace-future').getAttribute('d'),/^M.+ L/)
  const tick=await jump('contact')
  const point=await by('risk-contact').getAttribute('transform')
  assert.match(point,/^translate\(-14\.3/)
  assert.match(await by('risk-trace-past').getAttribute('d'),/^M.+ L/)
  assert.equal(await by('risk-trace-future').getAttribute('d'),'')
  assert.equal(await text('junction-caption'),'Approach straight · Right edge line')
  assert.match(await text('shared-reading'),/km\/h/)
  assert.match(await text('timestamp'),/Approach straight/)
  for(const [w,h] of [[1280,800],[320,700],[760,400]])await visibleContact(w,h)
  await click('camera')
  await advance()
  assert.ok(await by('junction-paths').isHidden())
  await by('observations').selectOption(String(tick))
  await advance()
  assert.ok(await by('junction-paths').isVisible())
  for(const visible of [false,true]) {
    await click('show-paths')
    await advance()
    assert.equal(await by('junction-paths').isVisible(),visible)
  }
  for(const [locale,title] of [['sv','Infartssträcka · Höger kantlinje'],['fi','Lähestymissuora · Oikea reunaviiva']]) {
    await reload()
    await language(locale)
    await savedReplay()
    assert.equal(await jump('contact'),tick)
    assert.equal(await text('junction-caption'),title)
    assert.ok((await text('rule-events')).includes(title))
    assert.equal(await by('risk-contact').getAttribute('transform'),point)
    await visibleContact(360,780)
    await jump('steer')
    assert.equal(await by('risk-contact').getAttribute('display'),'none')
  }
  return {tick,point,languages:3}
}
