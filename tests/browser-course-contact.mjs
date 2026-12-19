import assert from 'node:assert/strict'
import {replayBrowser,resizeOverhead} from './replay-browser.mjs'

export default async function courseContact(page,base) {
  const {by,text,click,language,ready,savedReplay,reload}=await replayBrowser(page)
  await page.goto(base)
  await ready()
  const ticks=[]
  for(const back of [false,true]) {
    await language('en')
    await by('exercise').selectOption(back?'course-reverse':'course-start-stop')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(back=>{
      const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      window.advance()
      key('ArrowDown',true)
      for(const code of back?['Digit2','KeyE','Digit6']:['Digit8']) {
        key(code,true)
        window.advance()
        key(code,false)
      }
      key('ArrowDown',false)
      key('ArrowUp',true)
      key('KeyD',true)
      const steer=back?65:80
      for(let i=0;i<steer;i+=8) window.advance(Math.min(8,steer-i))
      key('KeyD',false)
      for(let i=0;i<120 && document.getElementById('review').hidden;i++) window.advance(8)
      key('ArrowUp',false)
    },back)
    await by('review').waitFor()
    const reading=back?'Rear right corner · Reversing · 10.8 km/h':'Front right corner · Driving forwards · 17.4 km/h'
    assert.ok((await text('feedback-tip')).includes(reading),await text('feedback-tip'))
    assert.equal(await by('rule-events li').count(),1,await text('rule-events'))
    assert.ok((await text('rule-events')).includes(reading))
    const marker=by('stop-contact')
    async function jump(key) {
      await by('junction-moments').locator('[data-moment^="'+key+'-"]').first().evaluate(node=>node.click())
      await page.evaluate(()=>window.advance())
    }
    await click('review')
    await jump('contact')
    const tick=Number(await by('timeline').inputValue())
    ticks.push(tick)
    assert.equal(tick,Number(await by('timeline').getAttribute('max')))
    assert.equal(await text('shared-reading'),reading)
    assert.equal(await text('junction-caption'),'Cone contact')
    assert.equal(await marker.getAttribute('display'),'inline')
    const position=await marker.getAttribute('transform')
    assert.match(position,/^translate\(/)
    await resizeOverhead(page,390,844)
    assert.ok(await marker.evaluate(node=>{
      const box=node.getBoundingClientRect(), road=document.querySelector('#viewport > canvas').getBoundingClientRect()
      return box.width>0 && box.top>=road.top && box.bottom<=road.bottom && box.left>=road.left && box.right<=road.right
    }),'Contact marker outside the road')
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/course-impact-'+tick+'.png'})
    await jump('move')
    assert.equal(await marker.getAttribute('display'),'none')
    await click('primary')
    await language('sv')
    await savedReplay()
    await jump('contact')
    assert.equal(Number(await by('timeline').inputValue()),tick)
    assert.equal(await marker.getAttribute('transform'),position)
    assert.equal(await text('shared-reading'),back?'Höger bakhörn · Backning · 10,8 km/h':'Höger framhörn · Körning framåt · 17,4 km/h')
    if(!back) {
      await page.setViewportSize({width:1280,height:900})
      await reload()
    }
  }
  return {ticks,saved:true}
}
