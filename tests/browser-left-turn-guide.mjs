import assert from 'node:assert/strict'
import {replayBrowser,resizeOverhead} from './replay-browser.mjs'

export default async function leftTurnGuide(page,base) {
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  const path=id=>by(id).getAttribute('d')
  async function checkView(width,height,actors) {
    await resizeOverhead(page,width,height)
    const margins=await page.evaluate(actors=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect()
      const svg=rect('#junction-paths svg'),caption=rect('#junction-caption'),place=rect('.location')
      const labels=Math.max(caption.right,place.right)
      const markers=actors.map(n=>rect('#oncoming-'+n+' circle'))
      const gap=markers.length===2 ? markers[0].top-markers[1].bottom : Infinity
      return {
        labels:caption.top-place.bottom,gap,
        diameter:Math.min(...markers.map(r=>r.width)),
        edge:Math.min(...markers.map(r=>Math.min(r.left-labels,svg.right-r.right,r.top-svg.top,svg.bottom-r.bottom))),
      }
    },actors)
    assert.ok(margins.gap>0 && margins.labels>0 && margins.edge>0 && margins.diameter>=17.8,
      width+'×'+height+' '+JSON.stringify(margins))
  }
  async function jump(key) {
    const moment=by('junction-guide').locator('[data-moment="'+key+'"]')
    assert.equal(await moment.count(),1,key+' in '+await text('junction-moments'))
    await moment.evaluate(node=>{node.click();window.advance()})
    assert.equal(await moment.getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function shot(key) {
    if(!process.env.LEFT_SCREENSHOTS) return
    await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'end'}))
    await page.screenshot({path:'output/left-'+key+'.png'})
  }
  async function drive(arrow) {
    await by('exercise').selectOption(arrow ? 'koivula-protected-left' : 'koivula-left-turn')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(wait=>{
      const el=id=>document.getElementById(id)
      const held=new Set()
      function key(code,on) {
        if(held.has(code)===on) return
        if(on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      window.advance()
      const gl=document.querySelector('canvas').getContext('webgl2')
      for(let t=0,i=0;t<1500 && el('review').hidden;i++) {
        const cue=el('description').textContent
        key('Digit2',t===0)
        key('KeyQ',t===8)
        key('KeyZ',t===16)
        key('ArrowDown',t<wait)
        key('ArrowUp',t>=wait && Number(el('speed').textContent)<14)
        key('KeyA',cue.startsWith('Steer left'))
        key('KeyD',cue.startsWith('Steer right'))
        const step=t<wait ? 8 : 6
        window.advance(step)
        t+=step
        if(i%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held) key(code,false)
      if(gl.isContextLost()) throw Error('Left turn WebGL context lost')
    },arrow ? 544 : 120)
    assert.ok(await by('review').isVisible(),await text('description'))
    if(arrow) assert.equal(await text('feedback-title'),'Safe left turn')
    await click('review')
    await page.evaluate(()=>window.advance())
    assert.equal(await by('left-turn-routes').getAttribute('display'),'inline')
    assert.equal(await by('roundabout-routes').getAttribute('display'),'none')
    assert.equal(await by('cycle-turn-routes').getAttribute('display'),'none')
    assert.equal(await path('own-path'),'')
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await drive(false)
  const mirror=await jump('mirrorCheck')
  await checkView(320,520,[0,1])
  await shot('start')
  await checkView(568,320,[0,1])
  const shoulder=await jump('shoulderCheck')
  const first=await jump('cleared0')
  await checkView(390,844,[0,1])
  await shot('phone-gap')
  await checkView(800,620,[0,1])
  assert.match(await text('junction-phase'),/second car is 36 m away.*29\.9 km\/h/)
  assert.ok(await by('shared-reading').isVisible())
  assert.match(await text('shared-reading'),/Car 1 .*Cleared the junction.*\nCar 2 · 29\.9 km\/h · To junction 36 m/)
  assert.equal(await path('turn-stop-line'),'')
  assert.ok(await path('trace-traffic-past'))
  assert.ok(await path('trace-following-future'))
  await shot('gap')
  const brake=await jump('yield')
  await checkView(800,620,[1])
  const braking=await text('shared-reading')
  assert.match(braking,/Car 2 .*Braking for you/)
  assert.doesNotMatch(braking,/Car 1 .*Braking/)
  await shot('brake')
  assert.equal(await text('junction-caption'),'Car 2')
  assert.notEqual(await by('oncoming-0').getAttribute('stroke'),await by('oncoming-1').getAttribute('stroke'))
  const contact=await jump('contact')
  assert.match(await text('shared-reading'),/Car 2 .*Gap 0 cm/)
  assert.equal(await path('oncoming-gap-1'),'')
  assert.equal(contact,554)
  assert.ok(mirror<shoulder && shoulder<first && first<brake && brake<contact)
  assert.ok(await path('trace-player-past'))
  assert.equal(await path('trace-following-future'),'')
  await shot('contact')
  await click('camera')
  assert.equal(await jump('yield'),brake)
  assert.equal(await page.locator('.side-replay-labels').count(),0)
  assert.ok(await by('junction-paths').isHidden())
  assert.equal(await text('shared-reading'),braking)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.match(await text('junction-guide-title'),/mötande trafik/)
  assert.equal(await jump('contact'),contact)
  assert.equal(await text('junction-caption'),'Bil 2')
  assert.match(await text('shared-reading'),/Bil 2 .*Avstånd 0 cm/)

  await reload()
  await language('en')
  await drive(true)
  assert.equal(await jump('arrow-red'),0)
  await checkView(1320,840,[0,1])
  assert.ok(await path('turn-stop-line'))
  const red=await by('turn-stop-line').getAttribute('stroke')
  const readyAt=await jump('arrow-red-amber')
  assert.match(await text('shared-reading'),/Car 2 .*Braking for the light/)
  const green=await jump('arrow-green')
  await checkView(1320,840,[1])
  assert.match(await text('shared-reading'),/Green · To stop line/)
  assert.match(await text('shared-reading'),/Car 2 .*Waiting at the light/)
  assert.notEqual(await by('turn-stop-line').getAttribute('stroke'),red)
  const line=await jump('line')
  assert.doesNotMatch(await text('shared-reading'),/To stop line/)
  assert.match(await text('junction-caption'),/Green/)
  await shot('green')
  const turn=await jump('turn')
  assert.match(await path('oncoming-gap-1'),/^M.+ L/)
  assert.equal(await path('oncoming-gap-0'),'')
  const complete=await jump('complete')
  assert.deepEqual([readyAt,green],[480,540])
  assert.ok(green<line && line<turn && turn<complete)
  assert.equal(await by('observations').locator('option').filter({hasText:'Crossed the stop line'}).getAttribute('value'),String(line))
  await click('show-paths')
  await page.evaluate(()=>window.advance())
  assert.ok(await by('junction-paths').isHidden())
  await click('show-paths')
  await click('primary')
  assert.equal(await page.locator('.side-replay-labels').count(),0)
  await language('fi')
  await savedReplay()
  assert.equal(await jump('line'),line)
  await checkView(568,320,[1])
  await checkView(390,844,[1])
  assert.match(await text('shared-reading'),/2\. auto .*Odottaa valoissa/)
  assert.match(await text('junction-caption'),/Vihreä/)
  assert.equal(await jump('complete'),complete)
  await checkView(390,844,[1])
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  await shot('mobile')
  return {first,brake,contact,green,line,turn,complete}
}
