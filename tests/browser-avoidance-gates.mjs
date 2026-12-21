import assert from 'node:assert/strict'
import {replayBrowser,resizeOverhead} from './replay-browser.mjs'

export default async function avoidanceGates(page,base) {
  const {by,text,click,ready,language,savedReplay,reload}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  const advance=()=>page.evaluate(()=>window.advance())
  const moment=key=>by('junction-moments').locator('[data-moment="'+key+'"]')
  async function jump(key) {
    await moment(key).press('Enter')
    await advance()
    assert.equal(await moment(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function run(first,back) {
    await by('exercise').selectOption('course-avoidance-dry')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    // Physics can finish loading asynchronously. Start the fixed clock in drive mode.
    await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='drive',null,{polling:25})
    await page.evaluate(([first,back])=>{
      const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      window.advance()
      for(let t=0;t<720 && document.getElementById('review').hidden;) {
        if(t===0) key('KeyD',true)
        if(t===first) key('KeyD',false)
        if(back && t===260) key('KeyA',true)
        if(back && t===260+back) key('KeyA',false)
        const n=Math.min(8,[first,260,260+back,720].find(x=>x>t)-t)
        window.advance(n)
        t+=n
      }
    },[first,back])
    assert.equal(await by('drive-panel').getAttribute('data-mode'),'result',
      'Expected feedback after steering for '+first+' ticks and countersteering for '+back+' ticks')
    assert.ok(await by('review').isVisible())
    const body=await text('feedback-body'),tip=await text('feedback-tip')
    await click('review')
    await advance()
    assert.equal(await moment('finish').count(),0)
    return {body,tip}
  }
  async function visible(id,width,height) {
    await resizeOverhead(page,width,height)
    const result=await by(id).evaluate(node=>{
      const rect=node.getBoundingClientRect(),svg=node.ownerSVGElement.getBoundingClientRect()
      const caption=document.getElementById('junction-caption')
      const panel=document.getElementById('drive-panel')
      return {within:rect.width>0 && rect.left>=svg.left && rect.right<=svg.right &&
        rect.top>=svg.top && rect.bottom<=svg.bottom,below:rect.top>caption.getBoundingClientRect().bottom,
        fits:panel.scrollWidth<=panel.clientWidth && caption.scrollHeight<=caption.clientHeight+1}
    })
    assert.deepEqual(result,{within:true,below:true,fits:true})
  }
  const missed=await run(14,0)
  assert.match(missed.body,/Gate 2 · Return · Cone gate missed · too far right/)
  assert.match(missed.tip,/31.8 m.*left before the gate/)
  const centre=await jump('centre-1')
  assert.match(await text('junction-phase'),/rear of the car/)
  const clear=await jump('clear')
  assert.ok(clear>centre)
  assert.match(await text('junction-caption'),/cleared the cones/)
  await visible('risk-gate',360,780)
  const miss=await jump('miss')
  assert.ok(miss>clear)
  assert.equal(await by('risk-contact').getAttribute('display'),'none')
  assert.equal(await moment('centre-2').count(),0)
  assert.match(await by('risk-gate').getAttribute('d'),/^M-2\.6 -26\.55 /)
  await visible('risk-gate',320,700)
  await visible('risk-gate',1280,800)
  await reload()
  const clipped=await run(24,40)
  assert.match(clipped.body,/Gate 1 · Bypass · right cone/)
  assert.match(clipped.tip,/rear of the car/)
  assert.equal(await moment('clear').count(),0)
  assert.equal(await jump('steer'),1)
  await visible('risk-gate',320,700)
  assert.match(await by('risk-trace-future').getAttribute('d'),/^M.+ L/)
  const crossing=await jump('centre-1')
  assert.equal(await by('risk-contact').getAttribute('display'),'none')
  const contact=await jump('contact')
  assert.ok(contact>crossing)
  const point=await by('risk-contact').getAttribute('transform')
  const [x,z]=point.slice('translate('.length,-1).split(' ').map(Number)
  assert.ok(Math.hypot(x-7.2,z)<=.24)
  assert.match(await by('risk-trace-past').getAttribute('d'),/^M.+ L/)
  assert.equal(await by('risk-trace-future').getAttribute('d'),'')
  assert.equal(await text('junction-caption'),clipped.body)
  await visible('risk-contact',1280,800)
  await visible('risk-contact',760,400)
  await visible('risk-contact',320,700)
  await click('camera')
  await advance()
  assert.ok(await by('junction-paths').isHidden())
  await by('observations').selectOption(String(contact))
  await advance()
  assert.ok(await by('junction-paths').isVisible())
  for(const [locale,title] of [['sv','Port 1 · Undanmanöver · höger kon'],['fi','Portti 1 · Väistö · oikea kartio']]) {
    await reload()
    await language(locale)
    await savedReplay()
    assert.equal(await jump('contact'),contact)
    assert.ok((await text('junction-caption')).includes(title))
    assert.ok((await text('rule-events')).includes(title))
    assert.equal(await by('risk-contact').getAttribute('transform'),point)
    await visible('risk-contact',360,780)
    await jump('centre-1')
    assert.equal(await by('risk-contact').getAttribute('display'),'none')
  }
  return {centre,clear,miss,crossing,contact,point,languages:3}
}
