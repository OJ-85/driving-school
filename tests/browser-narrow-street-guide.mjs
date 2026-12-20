import assert from 'node:assert/strict'
import {resizeOverhead,replayBrowser} from './replay-browser.mjs'
import {visibleExplanation} from './browser-junction-guide.mjs'

export default async function narrowStreetGuide(page,base) {
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  const path=id=>by(id).getAttribute('d')
  async function jump(key) {
    const button=by('junction-guide').locator('button[data-moment="'+key+'"]')
    assert.equal(await button.count(),1,key+' in '+await text('junction-guide'))
    await button.evaluate(node=>{node.click();window.advance()})
    assert.equal(await button.getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  async function checkStreet(key,width,height) {
    await resizeOverhead(page,width,height)
    await by('viewport').evaluate(node=>node.scrollIntoView({block:'start'}))
    await page.locator('#meeting-signs img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())))
    const limits=await page.evaluate(()=>{
      const svg=document.querySelector('#junction-paths svg')
      const box=svg.viewBox.baseVal,rect=svg.getBoundingClientRect()
      const location=document.querySelector('.location').getBoundingClientRect()
      const caption=document.querySelector('#junction-caption').getBoundingClientRect()
      const leftKerb=rect.left+(-4.2-box.x)*rect.width/box.width
      const marker=(side,x,z)=>{
        const node=document.getElementById('meeting-'+side)
        const r=node.getBoundingClientRect()
        const post=rect.left+(x-box.x)*rect.width/box.width
        const level=rect.top+(z-box.y)*rect.height/box.height
        return r.left>=rect.left && r.right<=rect.right && r.top>=rect.top && r.bottom<=rect.bottom &&
          (r.left>=location.right || r.top>location.bottom) && (r.left>=caption.right || r.bottom<caption.top) &&
          (x<0 ? r.right<post : r.left>post) && Math.abs(r.top+r.height/2-level)<1 &&
          node.querySelector('img').getBoundingClientRect().width>=24
      }
      return {north:box.y,south:box.y+box.height,span:box.height,
        player:marker('player',3.65,21),oncoming:marker('oncoming',-3.65,-30),
        clear:leftKerb-Math.max(location.right,caption.right),gap:caption.top-location.bottom,
        bottom:rect.bottom-caption.bottom}
    })
    assert.ok(limits.north< -51 && limits.south>37 && limits.span<97,JSON.stringify(limits))
    assert.ok(limits.player && limits.oncoming,JSON.stringify(limits))
    assert.ok(limits.clear>0 && limits.gap>0 && limits.bottom>0,JSON.stringify(limits))
    if(process.env.NARROW_SCREENSHOTS) await page.screenshot({path:'output/narrow-'+key+'.png'})
  }
  async function drive(variant) {
    const priority=variant==='priority'
    await by('exercise').selectOption('koivula-narrow-'+variant)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const prompted=await page.evaluate(priority=>{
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
      let back=false,prompted,remaining=false
      for(let t=0;t<650 && el('review').hidden;t+=4) {
        const cue=el('description').textContent
        key('ArrowUp',!priority || Number(el('speed').textContent)<28)
        if(priority) {
          key('Digit1',t===0)
          key('KeyQ',t===4)
          key('KeyZ',t===8)
          key('KeyA',cue.startsWith('Steer left'))
          key('KeyD',cue.startsWith('Steer right'))
          const mirror=cue.includes('Check your right mirror')
          back ||= mirror
          if(mirror && !cue.includes('(Space)')) throw Error('Missing remapped mirror key: '+cue)
          key('Space',mirror)
          key('KeyE',cue.includes('right shoulder'))
          if(cue.includes('Distance until rear clears')) {
            const strip=el('road-caption')
            if(strip.hidden || strip.querySelector('.caption-text').textContent!==cue) throw Error('Stale clearance caption')
            remaining ||= cue.includes('<1 m')
          }
          const right=prompted===undefined && cue.includes('You have cleared')
          if (back && prompted===undefined && cue.startsWith('Steer right'))
            throw Error('Started the return before signalling and clearing the parked row: '+cue)
          key('KeyX',right)
          if(right) {
            if(!remaining || !cue.includes('Signal right (X)')) throw Error('Missing clearance or signal prompt: '+cue)
            prompted=t
          }
        }
        window.advance(4)
        if(t%96===92) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held) key(code,false)
      if(gl.isContextLost()) throw Error('Narrow street WebGL context lost')
      return prompted
    },priority)
    assert.ok(await by('review').isVisible(),await text('description'))
    const feedback=await text('feedback-title')
    await click('review')
    await page.evaluate(()=>window.advance())
    if(priority) assert.equal(feedback,'Safe meeting on the narrow street',await text('junction-moments'))
    assert.equal(await by('recorded-routes').getAttribute('display'),'inline')
    assert.equal(await by('left-turn-routes').getAttribute('display'),'none')
    assert.equal(await path('own-path'),'')
    return prompted
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await click('open-settings')
  await page.locator('#keyboard-panel summary').evaluate(node=>node.click())
  await by('binding-mirror-right').selectOption('Space')
  await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  const prompted=await drive('priority')
  assert.equal(await by('junction-guide').locator('[data-moment="speed"]').count(),0)
  assert.equal(await text('meeting-player'),'B3')
  assert.equal(await text('meeting-oncoming'),'B4')
  assert.match(await text('shared-reading'),/To sign 10\.8 m · B3 Priority over oncoming traffic/)
  await checkStreet('approach',320,520)
  await checkStreet('landscape',568,320)
  await checkStreet('desktop',1180,910)
  assert.match(await text('junction-guide-title'),/B3/)
  const mirror=await jump('outMirror'),shoulder=await jump('outShoulder')
  const moved=await jump('moved')
  assert.ok(mirror<shoulder && shoulder<moved)
  assert.ok(await path('trace-player-future'))
  assert.ok(await path('trace-traffic-future'))
  const wait=await jump('waiting')
  assert.match(await text('junction-caption'),/waiting at B4/)
  assert.match(await text('shared-reading'),/Oncoming car · 0 km\/h · To sign 80 cm · B4/)
  await click('show-paths')
  await page.evaluate(()=>window.advance())
  assert.ok(await by('meeting-signs').isHidden())
  await click('show-paths')
  const back=await jump('backMirror'),right=await jump('backShoulder')
  const cleared=await jump('cleared'),returned=await jump('returned')
  assert.match(await text('shared-reading'),/Rear past the row/)
  assert.equal(await text('narrow-parked-number'),'3')
  assert.match(await path('narrow-parked-gap'),/^M.+ L/)
  await visibleExplanation(page)
  assert.ok(back<right && right<cleared && cleared<returned)
  // The driver samples captions every four simulation steps.
  assert.ok(prompted>=cleared && prompted<cleared+4 && prompted<returned,JSON.stringify({prompted,cleared,returned}))
  await checkStreet('return',800,620)
  await click('camera')
  assert.equal(await jump('moved'),moved)
  assert.ok(await by('junction-paths').isHidden())
  assert.ok(await by('meeting-signs').isHidden())
  assert.ok(await by('district-city').isVisible())
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.match(await text('junction-guide-title'),/Möte/)
  assert.equal(await jump('backMirror'),back)
  assert.match(await text('shared-reading'),/Parkerad bil 2 · Avstånd 1,5 m/)
  assert.equal(await jump('cleared'),cleared)
  assert.match(await text('shared-reading'),/Parkerad bil 3/)
  assert.match(await text('shared-reading'),/Bakänden förbi bilraden/)
  assert.equal(await jump('waiting'),wait)
  assert.match(await text('junction-caption'),/väntar vid B4/)
  assert.match(await text('shared-reading'),/Till märket 80 cm · B4 Väjningsplikt vid möte/)
  await checkStreet('waiting',360,780)
  await by('shared-reading').evaluate(node=>node.scrollIntoView({block:'center'}))
  assert.ok(await by('shared-reading').evaluate(node=>node.scrollWidth<=node.clientWidth &&
    node.getBoundingClientRect().top>=document.getElementById('viewport').getBoundingClientRect().bottom))
  if(process.env.NARROW_SCREENSHOTS) await page.screenshot({path:'output/narrow-readings.png'})

  await reload()
  await language('en')
  await drive('yield')
  const excess=await jump('speed')
  assert.match(await text('junction-phase'),/The limit was 30 km\/h/)
  assert.ok(await by('speed').evaluate(node=>node.classList.contains('over-limit')))
  await by('jump').press('Enter')
  assert.equal(Number(await by('timeline').inputValue()),177)
  const impact=await jump('parked0')
  await visibleExplanation(page)
  assert.match(await text('shared-reading'),/Parked car 1 · Gap 0 cm/)
  assert.equal(await text('narrow-parked-distance'),'0 cm')
  assert.equal(await path('narrow-parked-gap'),'')
  assert.ok(excess<impact)
  assert.equal(impact,177)
  assert.equal(await path('trace-player-future'),'')
  assert.equal(await by('junction-checks').locator('[data-moment]').count(),0)
  await click('primary')
  await language('fi')
  await savedReplay()
  await page.setViewportSize({width:390,height:844})
  assert.equal(await jump('speed'),excess)
  assert.match(await text('junction-phase'),/Rajoitus oli 30 km\/h/)
  assert.equal(await jump('parked0'),impact)
  await visibleExplanation(page)
  assert.match(await text('shared-reading'),/1\. pysäköity auto · Väli 0 cm/)
  assert.equal(await text('narrow-parked-number'),'1')
  assert.match(await text('junction-phase'),/takakulma/)
  assert.equal(await text('meeting-player'),'B4')
  assert.equal(await text('meeting-oncoming'),'B3')
  assert.match(await text('shared-reading'),/B4 Väistämisvelvollisuus kohdattaessa/)
  assert.ok(await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth))
  await checkStreet('mobile',390,844)
  await click('primary')
  await drive('street')
  assert.ok(await by('meeting-signs').isHidden())
  assert.doesNotMatch(await text('shared-reading'),/B3|B4|Merkille/)
  assert.equal((await text('shared-reading')).match(/km\/h/g)?.length,2)
  return {mirror,shoulder,moved,wait,back,right,cleared,prompted,returned,impact}
}
