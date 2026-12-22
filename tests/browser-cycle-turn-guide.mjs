import assert from 'node:assert/strict'
import {replayBrowser,resizeOverhead} from './replay-browser.mjs'
import {visibleExplanation} from './browser-junction-guide.mjs'

export default async function cycleTurnGuide(page,base) {
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  const moment=key=>by('junction-guide').locator('[data-moment="'+key+'"]')
  async function checkView(width,height,occupied) {
    await resizeOverhead(page,width,height)
    const margins=await page.evaluate(()=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect()
      const svg=rect('#junction-paths svg'),caption=rect('#junction-caption'),place=rect('.location')
      const labels=Math.max(caption.right,place.right)
      const clearance=selector=>{
        const r=rect(selector)
        return Math.min(r.width,r.height,r.left-labels,svg.right-r.right,r.top-svg.top,svg.bottom-r.bottom)
      }
      return {labels:caption.top-place.bottom,rider:clearance('#rider-position'),
        arrow:clearance('#trace-traffic-arrow'),crossing:clearance('#rider-crossing')}
    })
    assert.equal(await by('rider-crossing').getAttribute('display'),occupied ? 'inline' : 'none')
    if(!occupied) delete margins.crossing
    for(const [key,value] of Object.entries(margins)) assert.ok(value>0,width+'×'+height+' '+key+' margin '+value)
  }
  async function jump(key) {
    assert.equal(await moment(key).count(),1,key+' in '+await text('junction-moments'))
    await moment(key).evaluate(node=>{node.click();window.advance()})
    assert.equal(await moment(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function compare(title,car,alongside,ahead) {
    const snapshot=()=>Promise.all([by('timeline').inputValue(),text('title'),text('rule-events'),
      text('junction-phase'),text('shared-reading'),text('camera'),by('replay-speed').inputValue()])
    const before=await snapshot()
    await by('compare-junction').press('Enter')
    await page.evaluate(()=>window.advance())
    assert.match(await text('title'),title)
    assert.ok(await by('feedback').isHidden())
    assert.ok(await by('jump').isHidden())
    const first=await jump('mirrorCheck')
    assert.ok(first<await jump('indicate'))
    const shoulder=await jump('shoulderCheck')
    assert.match(await text('shared-reading'),alongside)
    assert.match(await text('shared-reading'),car)
    assert.ok(shoulder<await jump('crossing'))
    const stop=await jump('stopped')
    assert.match(await text('shared-reading'),/ · 0 km\/h/)
    assert.equal(await by('rider-crossing').getAttribute('display'),'inline')
    await visibleExplanation(page)
    if(process.env.CYCLE_SCREENSHOTS) await page.screenshot({path:'output/cycle-comparison-stop-'+page.viewportSize().width+'.png'})
    assert.ok(stop<await jump('across'))
    assert.equal(await by('rider-crossing').getAttribute('display'),'none')
    const last=await jump('lastMirror')
    const move=await jump('resumed')
    assert.ok(last<move && move<await jump('lastShoulder'))
    assert.match(await text('shared-reading'),ahead)
    assert.ok(await jump('turn')<await jump('indicatorOff'))
    await by('timeline').evaluate(node=>{
      node.value=node.max
      node.dispatchEvent(new Event('input',{bubbles:true}))
      window.advance()
    })
    assert.match(await text('junction-phase'),/tuloksesi säilyi|resultat ändrades inte|result is unchanged/)
    await click('compare-junction')
    await page.evaluate(()=>window.advance())
    assert.deepEqual(await snapshot(),before)
    assert.equal(await text('comparison-note'),'')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'compare-junction')
  }
  async function drive(scooter,wait,late=false) {
    await by('exercise').selectOption(scooter ? 'koivula-scooter-turn' : 'koivula-cycle-turn')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const prompts=await page.evaluate(({wait,late})=>{
      const el=id=>document.getElementById(id)
      const held=new Set()
      function key(code,on) {
        if(held.has(code)===on) return
        if(on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      window.advance()
      let entering,cleared,steered
      for(let t=0;t<1300 && el('review').hidden;) {
        const cue=el('description').textContent
        if(!wait && t===174 && (!cue.includes('The e-scooter rider is approaching') ||
          !cue.includes('Wait') || cue.includes('Steer right')))
          throw Error('Expected warning before deliberate early turn: '+cue)
        if(wait) {
          if(cue.includes('The cyclist is crossing')) entering ??= t
          if(cue.includes('The cyclist has crossed')) cleared ??= t
          if(cue.startsWith('Steer right')) steered ??= t
        }
        key('Digit3',late ? t===204 : t===0 || wait>0 && t>=wait+48 && t<wait+56)
        key('KeyE',late ? t===214 : t===8 || wait>0 && t===wait+60)
        key('KeyZ',wait===0 && t===16)
        key('KeyX',wait===0 ? t===208 : t===16)
        key('ArrowDown',t<wait)
        // A held steering key has less lock at speed. Slow down for the tight bend.
        key('ArrowUp',t>=wait && Number(el('speed').textContent)<(wait ? 14 : 18))
        key('KeyA',cue.startsWith('Steer left'))
        // Repeat the original early turn even though the instructor warns us.
        key('KeyD',wait ? cue.startsWith('Steer right') : t>=174)
        const step=t<wait ? 8 : 2
        window.advance(step)
        t+=step
      }
      for(const code of held) key(code,false)
      return {entering,cleared,steered}
    },{wait,late})
    assert.ok(await by('review').isVisible(),await text('description'))
    await click('review')
    await page.evaluate(()=>window.advance())
    assert.equal(await by('cycle-turn-routes').getAttribute('display'),'inline')
    assert.equal(await by('roundabout-routes').getAttribute('display'),'none')
    assert.equal(await by('recorded-routes').getAttribute('display'),'inline')
    assert.equal(await by('own-path').getAttribute('d'),'')
    return prompts
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await drive(true,0)
  assert.match(await text('junction-guide-title'),/e-scooter rider/)
  const mirror=await jump('mirrorCheck')
  assert.equal(await by('junction-guide').locator('[data-moment="lastMirror"]').count(),0)
  assert.ok(await by('shared-reading').isVisible())
  assert.match(await text('shared-reading'),/Your car .*Gap .*\nE-scooter rider .*To cycle crossing/)
  async function shot(key) {
    if(!process.env.CYCLE_SCREENSHOTS) return
    if(key!=='mobile') await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'end'}))
    await page.screenshot({path:'output/cycle-'+key+'.png'})
  }
  const shoulder=await jump('shoulderCheck')
  await checkView(568,320,false)
  await checkView(800,620,false)
  const turn=await jump('turn')
  assert.equal(await jump('signal'),turn)
  assert.match(await text('junction-phase'),/opposite direction/)
  assert.match(await text('shared-reading'),/Your car .*Left indicator on/)
  const atTurn=await text('shared-reading')
  assert.match(await by('rider-gap').getAttribute('d'),/^M.+ L/)
  await shot('turn')
  assert.equal(await jump('oppositeIndicator'),17)
  assert.equal(await jump('indicate'),209)
  assert.match(await text('shared-reading'),/Your car .*Right indicator on/)
  assert.match(await text('junction-moments'),/Right indicator on · 0\.13 s after the turn began/)
  const contact=await jump('scooterContact')
  assert.equal(await by('rider-crossing').getAttribute('display'),'inline')
  assert.match(await text('shared-reading'),/Gap 0 cm/)
  assert.equal(await by('rider-gap').getAttribute('d'),'')
  assert.ok(mirror<shoulder && shoulder<turn && turn<=contact)
  assert.equal(contact,238)
  await compare(/same cycle crossing/,/^Yellow car/,/Alongside the car/,/Ahead of the car/)
  assert.equal(await by('trace-traffic-future').getAttribute('d'),'')
  assert.match(await text('junction-phase'),/e-scooter/)
  await shot('contact')
  assert.ok(await by('trace-player-past').getAttribute('d'))
  assert.ok(await by('trace-traffic-past').getAttribute('d'))
  await click('camera')
  assert.equal(await jump('turn'),turn)
  assert.ok(await by('junction-paths').isHidden())
  assert.equal(await text('shared-reading'),atTurn)
  assert.equal(await page.locator('.side-replay-labels').count(),0)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.match(await text('junction-guide-title'),/elsparkcyklisten/)
  await by('jump').press('Enter')
  assert.equal(await by('timeline').inputValue(),String(contact))
  assert.match(await text('junction-phase'),/^Kollision med elsparkcyklisten/)
  assert.match(await text('shared-reading'),/Höger sidospegel .*före svängen/)
  await visibleExplanation(page)
  assert.equal(await jump('signal'),turn)
  assert.match(await text('junction-phase'),/motsatt håll/)
  assert.equal(await jump('scooterContact'),contact)
  assert.match(await text('shared-reading'),/Avstånd 0 cm\nElsparkcyklisten/)
  await compare(/samma cykelöverfart/,/^Den gula bilen/,/Bredvid bilen/,/Framför bilen/)
  assert.match(await text('junction-phase'),/elsparkcykl/)

  await reload()
  await language('en')
  const prompts=await drive(false,336)
  assert.match(await text('junction-guide-title'),/cyclist/)
  const entry=await jump('crossing')
  await checkView(1320,840,true)
  assert.match(await text('shared-reading'),/Cyclist .*On cycle crossing/)
  await shot('entry')
  const y=Number(await by('rider-position').getAttribute('cy'))
  assert.ok(await by('trace-traffic-future').getAttribute('d'))
  const clear=await jump('across')
  assert.ok(prompts.entering>=entry && prompts.entering<entry+8,JSON.stringify(prompts))
  assert.ok(prompts.cleared>=clear && prompts.cleared<clear+8,JSON.stringify(prompts))
  assert.ok(prompts.steered>prompts.cleared)
  await checkView(1320,840,false)
  assert.match(await text('shared-reading'),/Clear of cycle crossing/)
  assert.doesNotMatch(await text('shared-reading'),/Gap|Braking|Waiting/)
  assert.equal(await by('rider-gap').getAttribute('d'),'')
  assert.ok(Number(await by('rider-position').getAttribute('cy'))<y)
  assert.equal(await jump('lastMirror'),385)
  assert.equal(await text('junction-caption'),'Right side mirror')
  assert.equal(await jump('lastShoulder'),397)
  assert.equal(await text('junction-caption'),'Over the right shoulder')
  assert.ok(entry<clear && clear<385 && 397<await jump('turn'))
  assert.deepEqual([entry,clear],[204,300])
  await by('timeline').evaluate(node=>{
    node.value=node.max
    node.dispatchEvent(new Event('input',{bubbles:true}))
    window.advance()
  })
  assert.match(await text('junction-phase'),/without obstructing the cyclist/)
  assert.equal(await by('observations').locator('option').filter({hasText:'Turn started'}).count(),1)
  await click('show-paths')
  await page.evaluate(()=>window.advance())
  assert.ok(await by('junction-paths').isHidden())
  await click('show-paths')
  await click('primary')
  assert.equal(await page.locator('.side-replay-labels').count(),0)
  await language('fi')
  await savedReplay()
  assert.equal(await jump('lastMirror'),385)
  assert.match(await text('junction-moments'),/Viimeinen tarkistus · Oikea sivupeili .*ennen käännöstä/)
  assert.equal(await jump('crossing'),entry)
  await checkView(320,520,true)
  await shot('compact')
  assert.match(await text('shared-reading'),/Pyöräilijä .*Jatkeella/)
  assert.equal(await jump('across'),clear)
  await checkView(568,320,false)
  await checkView(390,844,false)
  assert.match(await text('shared-reading'),/Jatkeen yli/)
  assert.match(await text('junction-guide-title'),/pyöräilijää/)
  await compare(/samalla pyörätien jatkeella/,/^Keltainen auto/,/Auton rinnalla/,/Auton edellä/)
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  await by('shared-reading').evaluate(node=>node.scrollIntoView({block:'start'}))
  assert.ok(await by('shared-reading').evaluate(node=>{
    const r=node.getBoundingClientRect()
    return r.top>=document.getElementById('viewport').getBoundingClientRect().bottom-1 &&
      r.bottom<=innerHeight && node.scrollWidth<=node.clientWidth
  }))
  await shot('mobile')
  await jump('turn')
  assert.match(await text('shared-reading'),/Oikea sivupeili .*ennen käännöstä/)
  await visibleExplanation(page)
  await reload()
  await language('en')
  await page.setViewportSize({width:1024,height:600})
  await drive(true,0,true)
  await by('jump').press('Enter')
  assert.equal(await by('timeline').inputValue(),String(contact))
  assert.match(await text('junction-phase'),/^Collision with the e-scooter rider/)
  await visibleExplanation(page)
  const timing=await text('shared-reading')
  assert.match(timing,/Right side mirror · 0\.07 s after the turn began\nOver the right shoulder · 0\.23 s after/)
  await page.setViewportSize({width:360,height:740})
  await savedReplay()
  await moment('turn').press('Enter')
  await visibleExplanation(page)
  assert.equal((await text('shared-reading')).match(/Not checked yet/g)?.length,2)
  await moment('lateMirror').press('Enter')
  await visibleExplanation(page)
  assert.match(await text('shared-reading'),/Over the right shoulder · Not checked yet/)
  await by('jump').press('Enter')
  await visibleExplanation(page)
  assert.equal(await text('shared-reading'),timing)
  assert.ok(await by('shared-reading').evaluate(node=>node.getBoundingClientRect().bottom<=innerHeight))
  return {mirror,shoulder,turn,contact,entry,clear,prompts}
}
