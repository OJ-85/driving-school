import assert from 'node:assert/strict'
import {replayBrowser,resizeOverhead} from './replay-browser.mjs'
import {visibleExplanation} from './browser-junction-guide.mjs'

export default async function roundaboutGuide(page,base) {
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  const moment=key=>by('junction-guide').locator('[data-moment="'+key+'"]')
  const path=id=>by(id).getAttribute('d')
  const draw=()=>page.evaluate(()=>window.advance())
  async function checkExit(width,height,radius) {
    await resizeOverhead(page,width,height)
    const margins=await page.evaluate(radius=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect()
      const road=rect('#junction-paths svg'),arrow=rect('#ring-target circle')
      const caption=rect('#junction-caption'),place=rect('.location')
      const box=document.querySelector('#junction-paths svg').viewBox.baseVal
      const top=Math.max(caption.bottom,place.bottom)
      const project=z=>road.top+(z-box.y)*road.height/box.height
      return {
        labelGap:caption.left-place.right,
        marker:Math.min(arrow.top-top,arrow.left-road.left,road.right-arrow.right,road.bottom-arrow.bottom),
        ring:Math.min(project(-radius)-top,road.bottom-project(radius)),
      }
    },radius)
    for(const [key,value] of Object.entries(margins)) assert.ok(value>0,width+'×'+height+' '+key+' margin '+value)
  }
  async function jump(key) {
    assert.equal(await moment(key).count(),1,key+' in '+await text('junction-moments'))
    await moment(key).evaluate(node=>{node.click();window.advance()})
    assert.equal(await moment(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function shot(key) {
    if(!process.env.ROUNDABOUT_SCREENSHOTS) return
    await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'end'}))
    await page.screenshot({path:'output/ring-'+key+'.png'})
  }
  async function drive(dual,wait,cancel=false) {
    await by('exercise').selectOption(dual ? 'asemanaukio-two-lane' : 'koivula-roundabout')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(({dual,wait,cancel})=>{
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
      let signalled=false, passed=false,cancelAt=-1
      for(let t=0;t<2000 && el('review').hidden;t+=8) {
        const cue=el('description').textContent
        const exit=!signalled && cue.includes(dual?'Puistotie is the next exit':'You have passed the first exit')
        if(exit) {
          signalled=true
          if(cancel) cancelAt=t+48
        }
        if(cue.includes('The car has passed your entrance')) passed=true
        key('ArrowLeft',!dual && (wait===0 ? t===0 : cue.includes('←')))
        key('Digit3',dual && t===wait+8)
        key('KeyE',dual && t===wait+16)
        key('KeyX',exit || t===cancelAt || dual && t===wait+24)
        const speed=Number(el('speed').textContent)
        key('ArrowDown',!dual && wait!==0 && !passed)
        key('ArrowUp',dual ? speed<15 : wait===0 || passed && speed<18)
        key('KeyA',cue.startsWith('Steer left'))
        key('KeyD',cue.startsWith('Steer right'))
        window.advance(8)
        if(t%200===192) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held) key(code,false)
      if(gl.isContextLost()) throw Error('Roundabout WebGL context lost')
    },{dual,wait,cancel})
    assert.ok(await by('review').isVisible(),await text('description'))
    assert.ok(await by('junction-paths').isHidden())
    await click('review')
    await draw()
    assert.equal(await by('roundabout-routes').getAttribute('display'),'inline')
    assert.equal(await path('own-path'),'')
    assert.ok(await by('junction-paths').isVisible())
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await drive(false,0)
  const left=await jump('lookLeft')
  assert.match(await text('shared-reading'),/To give-way line/)
  assert.doesNotMatch(await text('shared-reading'),/Braking/)
  assert.equal(await path('ring-gap'),'')
  const forced=await jump('yield')
  await visibleExplanation(page)
  assert.match(await text('junction-phase'),/circulating traffic/)
  assert.match(await text('junction-phase'),/braked before your car reached the give-way line/)
  const atBrake=await text('shared-reading')
  assert.match(atBrake,/Circulating car · 21.4 km\/h · Braking · Gap/)
  assert.match(await path('ring-gap'),/^M.+ L/)
  assert.ok(await path('trace-player-future'))
  assert.ok(await path('trace-traffic-future'))
  await checkExit(320,520,13.3)
  await checkExit(1320,840,13.3)
  await jump('yield')
  await shot('yield')
  const entry=await jump('entry')
  assert.doesNotMatch(await text('shared-reading'),/give-way line/)
  const contact=await jump('contact')
  assert.match(await text('shared-reading'),/Gap 0 cm/)
  assert.equal(await path('ring-gap'),'')
  assert.ok(left<forced && forced<entry && entry<contact)
  assert.equal(await path('trace-player-future'),'')
  assert.ok(await path('trace-player-past'))
  await click('camera')
  assert.equal(await jump('yield'),forced)
  assert.equal(await page.locator('.roundabout-replay').count(),0)
  assert.ok(await by('junction-paths').isHidden())
  assert.equal(await text('shared-reading'),atBrake)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.match(await text('junction-guide-title'),/Väj/)
  assert.equal(await jump('yield'),forced)
  assert.match(await text('shared-reading'),/Bromsar · Avstånd/)
  assert.equal(await jump('contact'),contact)
  await visibleExplanation(page)

  await reload()
  await page.setViewportSize({width:740,height:580})
  await language('en')
  await drive(false,'cue')
  const passing=await jump('passing')
  assert.match(await text('junction-phase'),/car is passing your entrance/)
  const passed=await jump('passed')
  assert.match(await text('junction-phase'),/Check for other traffic/)
  assert.ok(passing<passed && passed<await jump('entry'))
  await click('primary')
  await language('fi')
  await savedReplay()
  assert.equal(await jump('passing'),passing)
  assert.equal(await jump('passed'),passed)
  assert.match(await text('junction-phase'),/Tarkista muu liikenne/)
  await reload()
  await page.setViewportSize({width:1024,height:600})
  await language('en')
  await drive(false,'cue',true)
  await by('jump').press('Enter')
  await visibleExplanation(page)
  const fault=Number(await by('timeline').inputValue())
  assert.match(await text('junction-phase'),/went off before you started to exit/)
  assert.match(await text('shared-reading'),/Last indicator change · Indicator off · 2\.18 s before exiting\nExit 2 · Puistotie/)
  const on=await jump('indicate')
  assert.match(await text('shared-reading'),/Right indicator on · 2\.98 s before exiting/)
  const off=await jump('indicatorOff')
  assert.equal(off-on,48)
  assert.equal(await jump('leave'),fault)
  assert.equal(fault-off,131)
  await page.setViewportSize({width:360,height:740})
  for(const [lang,change,message] of [
    ['sv',/Blinkern slocknade · 2,18 s före utfarten/,/slocknade innan du började köra ut/],
    ['fi',/Vilkku sammui · 2,18 s ennen poistumista/,/sammui ennen poistumista/],
  ]) {
    await click('primary')
    await language(lang)
    await savedReplay()
    await moment('indicatorOff').press('Enter')
    assert.equal(await by('timeline').inputValue(),String(off))
    await visibleExplanation(page)
    await moment('signal').press('Enter')
    await visibleExplanation(page)
    assert.match(await text('junction-phase'),message)
    assert.match(await text('shared-reading'),change)
    assert.ok(await by('shared-reading').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight && el.scrollWidth<=el.clientWidth))
  }
  await page.setViewportSize({width:740,height:580})
  await reload()
  await language('en')
  await drive(true,400)
  assert.equal(await moment('passed').count(),0)
  const mirror=await jump('mirror')
  const shoulder=await jump('shoulder')
  const signal=await jump('laneSignal')
  const change=await jump('change')
  assert.match(await text('shared-reading'),/Outer-lane car/)
  assert.doesNotMatch(await text('shared-reading'),/give-way line/)
  assert.ok(mirror<shoulder && shoulder<signal && signal<change)
  assert.equal(await by('observations').locator('option').filter({hasText:'Lane change started'}).getAttribute('value'),String(change))
  assert.ok((await path('trace-player-future')).split('L').length>5)
  await checkExit(568,320,22)
  await checkExit(1320,840,22)
  await jump('change')
  await shot('change')
  const outer=await jump('outer')
  const indicate=await jump('indicate')
  const leave=await jump('leave')
  await checkExit(1320,840,22)
  assert.ok(change<outer && outer<indicate && indicate<leave)
  await click('show-paths')
  await draw()
  assert.ok(await by('junction-paths').isHidden())
  // Firefox can restore the unchecked control on reload. Turn the paths
  // back on before measuring the overlay in the saved drive.
  await click('show-paths')
  await draw()
  assert.ok(await by('junction-paths').isVisible())
  await click('primary')
  assert.equal(await page.locator('.roundabout-replay').count(),0)
  await language('fi')
  await savedReplay()
  await checkExit(320,520,22)
  await shot('compact')
  await checkExit(390,844,22)
  assert.equal(await jump('change'),change)
  assert.equal(await jump('outer'),outer)
  assert.match(await text('shared-reading'),/Ulkokaistan auto/)
  assert.match(await text('junction-phase'),/ulkokaistalle/)
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  await shot('mobile')
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await jump('leave'),leave)
  await checkExit(568,320,22)
  await checkExit(320,520,22)
  return {forced,entry,contact,passing,passed,mirror,shoulder,change,outer,leave}
}
