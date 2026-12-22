import assert from 'node:assert/strict'
import {replayBrowser,resizeOverhead} from './replay-browser.mjs'
import {visibleExplanation} from './browser-junction-guide.mjs'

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
  async function compare(arrow,title,car,wait,traffic) {
    const snapshot=()=>Promise.all([by('timeline').inputValue(),text('title'),text('rule-events'),
      text('junction-phase'),text('shared-reading'),text('camera'),by('replay-speed').inputValue()])
    const before=await snapshot()
    await by('compare-junction').press('Enter')
    await page.evaluate(()=>window.advance())
    assert.match(await text('title'),title)
    assert.match(await text('comparison-note'),arrow ? /arrow|nuolivaloa/ : /both oncoming|båda mötande/)
    assert.ok(await by('feedback').isHidden())
    assert.ok(await by('jump').isHidden())
    assert.ok(await jump('mirrorCheck')<await jump('indicate'))
    const stop=await jump('stopped')
    assert.match(await text('shared-reading'),car)
    assert.match(await text('shared-reading'),/ · 0 km\/h/)
    const clear=await jump(arrow?'arrow-green':'cleared1')
    assert.ok(stop<clear && clear<await jump('lastMirror'))
    const move=await jump('resumed')
    assert.match(await text('shared-reading'),wait)
    assert.match(await text('shared-reading'),traffic)
    await visibleExplanation(page)
    await shot('comparison-'+page.viewportSize().width)
    if(arrow) {
      assert.ok(move<await jump('line'))
      assert.match(await text('junction-caption'),/Green|Vihreä/)
    }
    assert.ok(move<await jump('lastShoulder'))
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
  async function drive(arrow,wait=arrow ? 544 : 120) {
    await by('exercise').selectOption(arrow ? 'koivula-protected-left' : 'koivula-left-turn')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const prompt=await page.evaluate(wait=>{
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
      const tip=el('bend-speed')
      let cleared=false,watchSecond,firstClear,green,turn
      for(let t=0,i=0;t<1500 && el('review').hidden;i++) {
        const cue=el('description').textContent
        if(t===8) {
          assertPrompt(!cue.includes('mirror') && cue.includes('left shoulder (Q)'))
        }
        if(t===16) assertPrompt(cue.includes('Signal left (Z)') && !cue.includes('shoulder'))
        function assertPrompt(ok) {
          if(!ok) throw Error('Unexpected guidance at '+t+': '+cue)
        }
        if(wait===120) {
          if(cue.includes('Check car 2')) firstClear ??= t
          if(cue.includes('Wait for car 2')) watchSecond ??= t
          if(t===456) assertPrompt(cue.includes('Wait for car 2') && !cue.includes('Steer left'))
        }
        if(wait===544) {
          if(t===480) assertPrompt(cue.includes('Wait for the green arrow') && cue.includes('Red and amber'))
          if(cue.includes('Left-turn arrow · Green')) green ??= t
          if(cue.startsWith('Steer left')) turn ??= t
        }
        key('Digit2',t===0)
        key('Digit1',t===wait+180)
        key('KeyQ',t===8 || t===wait+210)
        key('KeyZ',t===16 || wait===120 && t===498)
        key('ArrowDown',t<wait)
        // For the red-arrow violation, accelerate into the first oncoming
        // car's path. At the practice speed it has already cleared the turn.
        const target=tip.hidden ? Number(el('speed-limit').textContent)-2 : Number(tip.textContent.match(/(\d+) km\/h/)?.[1])
        if(wait===544) {
          if(tip.hidden) {
            if(el('place').textContent!=='Lehmustie' || target!==38) throw Error('Bend hint cleared before the exit')
            cleared=true
          } else if(cleared || target!==14) throw Error('Incorrect left-turn pace')
        }
        key('ArrowUp',wait===0 || t>=wait && Number(el('speed').textContent)<target)
        // Ignore the warning in the two recorded conflict drives.
        key('KeyA',wait===0 ? t>=128 : wait===120 ? t>=456 : cue.startsWith('Steer left'))
        key('KeyD',cue.startsWith('Steer right'))
        const step=wait===0 ? 2 : t<wait ? 8 : 6
        window.advance(step)
        t+=step
        if(i%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held) key(code,false)
      if(wait===544 && !cleared) throw Error('Bend hint remained after straightening')
      if(gl.isContextLost()) throw Error('Left turn WebGL context lost')
      return {firstClear,watchSecond,green,turn}
    },wait)
    assert.ok(await by('review').isVisible(),await text('description'))
    if(arrow && wait===544) assert.equal(await text('feedback-title'),'Safe left turn')
    await click('review')
    await page.evaluate(()=>window.advance())
    assert.equal(await by('left-turn-routes').getAttribute('display'),'inline')
    assert.equal(await by('roundabout-routes').getAttribute('display'),'none')
    assert.equal(await by('cycle-turn-routes').getAttribute('display'),'none')
    assert.equal(await path('own-path'),'')
    return prompt
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await page.setViewportSize({width:1024,height:600})
  const gapPrompt=await drive(false)
  await by('jump').press('Enter')
  await visibleExplanation(page)
  const firstIncident=Number(await by('timeline').inputValue())
  assert.match(await text('junction-phase'),/^Car 2 had to brake\..*8 m from the junction at 29\.9 km\/h/)
  assert.match(await text('shared-reading'),/Car 2 · 29\.6 km\/h · To junction 4\.1 m · Braking for you/)
  assert.match(await text('shared-reading'),/Left side mirror · 3\.08 s before turning/)
  await jump('turn')
  assert.match(await text('shared-reading'),/Car 2 · 29\.9 km\/h · To junction 8 m/)
  const mirror=await jump('mirrorCheck')
  await checkView(320,520,[0,1])
  await shot('start')
  await checkView(568,320,[0,1])
  const shoulder=await jump('shoulderCheck')
  const first=await jump('cleared0')
  assert.ok(gapPrompt.firstClear>=first && gapPrompt.firstClear<first+6,JSON.stringify(gapPrompt))
  assert.ok(gapPrompt.watchSecond>first && gapPrompt.watchSecond<456,JSON.stringify(gapPrompt))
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
  assert.equal(await jump('lastMirror'),301)
  assert.equal(await text('junction-caption'),'Left side mirror')
  assert.equal(await jump('lastShoulder'),331)
  assert.equal(await text('junction-caption'),'Over the left shoulder')
  assert.equal(await jump('indicatorOff'),499)
  assert.equal(await jump('signal'),499)
  assert.match(await text('junction-phase'),/went off during the turn/)
  assert.match(await text('shared-reading'),/Your car .*Indicator off/)
  await shot('cancelled')
  const brake=await jump('yield')
  assert.equal(firstIncident,brake)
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
  await compare(false,/Another left turn/,/^Yellow car/,/Stopped for 7\.4 s/,/Car 2 .*Cleared the junction/)
  await click('primary')
  await language('sv')
  await page.setViewportSize({width:360,height:740})
  await savedReplay()
  assert.match(await text('junction-guide-title'),/mötande trafik/)
  await by('jump').press('Enter')
  assert.equal(await by('timeline').inputValue(),String(brake))
  assert.match(await text('junction-phase'),/^Bil 2 måste bromsa\..*8 m från korsningen.*29,9 km\/h/)
  await visibleExplanation(page)
  assert.equal(await jump('lastMirror'),301)
  assert.match(await text('junction-moments'),/Sista kontrollen · Vänster sidospegel .*före svängen/)
  assert.equal(await jump('indicatorOff'),499)
  assert.match(await text('junction-phase'),/slocknade mitt i svängen/)
  assert.equal(await jump('contact'),contact)
  await visibleExplanation(page)
  assert.match(await text('junction-phase'),/^Du kolliderade med bil 2\..*8 m från korsningen/)
  assert.equal(await text('junction-caption'),'Bil 2')
  assert.match(await text('shared-reading'),/Bil 2 .*Avstånd 0 cm/)
  await compare(false,/En annan vänstersväng/,/^Den gula bilen/,/Stillastående i 7,4 s/,/Bil 2 .*Lämnade korsningen/)
  await click('primary')
  await language('fi')
  await savedReplay()
  await by('jump').press('Enter')
  await visibleExplanation(page)
  assert.match(await text('junction-phase'),/^2\. auto joutui jarruttamaan\..*8 m päässä risteyksestä.*29,9 km\/h/)

  await reload()
  await language('en')
  await page.setViewportSize({width:800,height:620})
  await drive(true,0)
  const excess=await jump('speed')
  assert.match(await text('junction-phase'),/The limit was 30 km\/h/)
  assert.match(await text('shared-reading'),/Koivukatu 30 km\/h/)
  assert.ok(await by('speed').evaluate(node=>node.classList.contains('over-limit')))
  await by('jump').press('Enter')
  await visibleExplanation(page)
  const violation=Number(await by('timeline').inputValue())
  assert.notEqual(violation,excess)
  assert.equal(violation,await jump('redLight'))
  assert.equal(violation,await jump('line'))
  assert.match(await text('junction-caption'),/Red/)
  assert.ok(await jump('contact')>violation)
  assert.match(await text('junction-phase'),/^You collided with car 1/)
  await compare(true,/Another left turn/,/^Yellow car/,/Stopped for 5\.82 s/,/Car 2 .*Waiting at the light/)
  await reload()
  const arrowPrompt=await drive(true)
  assert.equal(await by('junction-guide').locator('[data-moment="speed"]').count(),0)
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
  assert.equal(await jump('lastMirror'),725)
  assert.equal(await jump('lastShoulder'),755)
  assert.match(await text('junction-moments'),/Last check · Left side mirror · 3\.08 s before turning/)
  const line=await jump('line')
  assert.doesNotMatch(await text('shared-reading'),/To stop line/)
  assert.match(await text('junction-caption'),/Green/)
  await shot('green')
  const turn=await jump('turn')
  assert.match(await path('oncoming-gap-1'),/^M.+ L/)
  assert.equal(await path('oncoming-gap-0'),'')
  const complete=await jump('complete')
  assert.ok(await jump('indicatorOff')>=complete)
  assert.equal(await by('junction-guide').locator('[data-moment="signal"]').count(),0)
  assert.deepEqual([readyAt,green],[480,540])
  assert.ok(arrowPrompt.green>=green && arrowPrompt.green<green+8)
  assert.ok(line<arrowPrompt.turn && arrowPrompt.turn<turn)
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
  assert.equal(await jump('lastShoulder'),755)
  assert.match(await text('junction-moments'),/Viimeinen tarkistus · Vasemman olan yli · 2,58 s ennen käännöstä/)
  assert.equal(await jump('line'),line)
  await checkView(568,320,[1])
  await checkView(390,844,[1])
  assert.match(await text('shared-reading'),/2\. auto .*Odottaa valoissa/)
  assert.match(await text('junction-caption'),/Vihreä/)
  assert.equal(await jump('complete'),complete)
  await checkView(390,844,[1])
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  await shot('mobile')
  await compare(true,/Toinen vasen käännös/,/^Keltainen auto/,/Pysähdyksissä 5,82 s/,/2\. auto .*Odottaa valoissa/)
  return {first,brake,contact,green,line,turn,complete,gapPrompt,arrowPrompt}
}
