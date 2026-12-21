import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function bendSpeed(page,base) {
  const {by,text,ready,click,language}=await replayBrowser(page)
  const tip=by('bend-speed')
  await page.goto(base+'?seed=fixed')
  await ready()
  async function start(id) {
    await by('exercise').selectOption(id)
    assert.ok(await tip.isHidden())
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  async function level(value) {
    await click('open-settings')
    const summary=page.locator('summary[data-media-text="instructor"]')
    await summary.evaluate(n=>{if(!n.parentElement.open) n.click()})
    await by('instructor-level').selectOption(value)
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  }
  async function layout(width,height) {
    await page.setViewportSize({width,height})
    // Let ResizeObserver update the mirror projection before inspecting the frame.
    await page.evaluate(()=>new Promise(resolve=>{
      const observer=new ResizeObserver(()=>{observer.disconnect();window.advance();resolve()})
      observer.observe(document.querySelector('.viewport > canvas'))
    }))
    const fits=await tip.evaluate(t=>{
      const box=t.getBoundingClientRect(), panel=t.closest('.viewport').getBoundingClientRect()
      const speed=document.getElementById('speed').getBoundingClientRect()
      const dash=t.closest('.instrument').getBoundingClientRect()
      const caption=document.getElementById('road-caption').getBoundingClientRect()
      for(const label of document.querySelectorAll('.mirror:not(.center) span')) {
        const r=label.getBoundingClientRect()
        if(r.bottom>dash.top || (r.right>caption.left && r.left<caption.right && r.bottom>caption.top && r.top<caption.bottom)) return false
      }
      for(const selector of ['#mirror-left','#mirror-right','#road-caption']) {
        const node=document.querySelector(selector)
        if(!node.hidden && node.getBoundingClientRect().bottom>dash.top) return false
      }
      return box.width>0 && box.left>=panel.left && box.top>=panel.top && box.right<=panel.right &&
        box.bottom<=panel.bottom && (box.left>=speed.right || box.top>=speed.bottom)
    })
    if(process.env.BEND_SCREENSHOTS) await page.screenshot({path:'output/bend-'+width+'.png'})
    if(!fits) console.log(await page.evaluate(()=>['.viewport','.viewport > canvas','.instrument','#mirror-right','#road-caption','#speed','#bend-speed'].map(sel=>{
      const el=document.querySelector(sel),{left,top,width,height}=el.getBoundingClientRect()
      return {sel,left,top,width,height,display:getComputedStyle(el).display}
    })))
    assert.ok(fits,'Dashboard overlaps speed, captions or mirrors at '+width)
  }
  await start('koivula-cycle-turn')
  assert.match(await text('bend-speed'),/Hidasta\s+noin 14 km\/h/)
  const limit=await text('speed-limit')
  await layout(1280,800)
  await page.keyboard.down('ArrowDown')
  await page.evaluate(()=>{for(let i=0;i<10;i++) window.advance(8)})
  await page.keyboard.up('ArrowDown')
  assert.match(await text('bend-speed'),/Kaarrevinkki\s+noin 14 km\/h/)
  assert.equal(await text('speed-limit'),limit)
  await layout(800,620)
  await layout(360,780)
  await layout(320,540)
  await page.setViewportSize({width:1100,height:780})
  await click('primary')
  assert.ok(await tip.isHidden())
  await click('leave')
  await language('sv')
  await start('koivula-left-turn')
  assert.match(await text('bend-speed'),/Sakta in till\s+cirka 14 km\/h/)
  assert.equal(await text('speed-limit'),'30')
  await layout(360,780)
  await click('primary')
  assert.ok(await tip.isHidden())
  await click('leave')
  await page.setViewportSize({width:1100,height:780})
  await start('koivula-roundabout')
  assert.match(await text('bend-speed'),/Kurvtips\s+cirka 18 km\/h/)
  await page.keyboard.down('ArrowUp')
  await page.evaluate(()=>{for(let i=0;i<8;i++) window.advance(8)})
  await page.keyboard.up('ArrowUp')
  assert.match(await text('bend-speed'),/Sakta in till\s+cirka 18 km\/h/)
  await click('primary')
  await click('leave')
  await language('en')
  for(const setting of ['serious','off','all']) {
    await level(setting)
    await start('koivula-roundabout-first')
    assert.equal(await tip.isVisible(),setting==='all')
    const roundabout=await text('description')
    assert.match(roundabout,/Take the first exit.*Lehmustie/)
    if(setting==='all') assert.match(roundabout,/Look left.*Signal right \(X\)/)
    else {
      assert.match(roundabout,/Give way to traffic already on the roundabout/)
      assert.doesNotMatch(roundabout,/steer|look left|signal|\(X\)/i)
    }
    await click('primary')
    await click('leave')
    await start('koivula-protected-left')
    assert.equal(await tip.isVisible(),setting==='all')
    const arrow=await text('description')
    assert.match(arrow,/Left-turn arrow · Red/)
    if(setting==='all') assert.match(arrow,/Wait for the green arrow.*left mirror.*rear-view mirror/)
    else assert.equal(arrow,'Turn left onto Lehmustie. Left-turn arrow · Red.')
    if(setting==='all') assert.match(await text('bend-speed'),/Slow to\s+about 14 km\/h/)
    assert.equal(await text('speed-limit'),'30')
    await click('primary')
    await click('leave')
    await start('koivula-scooter-turn')
    assert.equal(await tip.isVisible(),setting==='all')
    if(setting==='all') {
      assert.match(await text('bend-speed'),/Slow to\s+about 14 km\/h/)
      assert.match(await text('description'),/^Check your right mirror/)
    } else assert.equal(await text('description'),'Turn right onto Lehmustie.')
    for (const key of ['3','e']) {
      assert.doesNotMatch(await text('description'),/The e-scooter rider/)
      await page.keyboard.down(key)
      await page.evaluate(()=>window.advance(5))
      await page.keyboard.up(key)
    }
    const cue=await text('description')
    if(setting==='all') assert.match(cue,/The e-scooter rider is approaching.*Signal right/)
    else assert.equal(cue,'Turn right onto Lehmustie.')
    await click('primary')
    await click('leave')
    await start('asemanaukio-two-lane')
    assert.ok(await tip.isHidden())
    const ring=await text('description')
    if(setting==='all') assert.match(ring,/close behind.*right mirror \(3\)/)
    else assert.equal(ring,'Leave from the outer lane onto Puistotie heading north.')
    await click('primary')
    await click('leave')
  }
  return {languages:3,levels:3,layouts:4}
}
