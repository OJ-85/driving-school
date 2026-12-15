import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function combinedPractice(page,base) {
  await exerciseBays(page,base,'koivula-practice')
}

async function checkBayView(page,combined) {
  for(const [width,height] of [[1180,910],[360,780],[320,520]]) {
    await page.setViewportSize({width,height})
    // Let the canvas ResizeObserver update the projection on our manual clock.
    await page.waitForFunction(()=>{
      window.advance()
      const svg=document.querySelector('#junction-paths svg')
      const box=svg.viewBox.baseVal
      return svg.clientWidth>0 && Math.abs(box.width/box.height-svg.clientWidth/svg.clientHeight)<.005
    },null,{polling:25})
    const bounds=await page.evaluate(()=>{
      const svg=document.querySelector('#junction-paths svg')
      const rect=svg.getBoundingClientRect()
      const view=svg.viewBox.baseVal
      const caption=document.querySelector('#junction-caption').getBoundingClientRect()
      const project=z=>rect.top+(z-view.y)*rect.height/view.height
      return {margin:project(-15)-caption.bottom,below:rect.bottom-project(10.5),span:view.height}
    })
    assert.ok(bounds.margin>0 && bounds.below>0,JSON.stringify({width,bounds}))
    if(width===1180) assert.ok(bounds.span<(combined ? 45 : 35),JSON.stringify(bounds))
    if(process.env.ROUTE_SCREENSHOTS)
      await page.screenshot({path:'output/'+(combined?'combined':'reverse')+'-framing-'+width+'.png'})
  }
}

// In the reverse-only drill the car stays still during the checks and shift.
// Compare the overhead view before braking, with the pedal held, and in R.
async function rearLights(page,shift) {
  const lights=await page.evaluate(shift=>{
    const source=document.querySelector('.viewport > canvas')
    const target=document.createElement('canvas')
    target.width=source.width
    target.height=source.height
    const g=target.getContext('2d',{willReadFrequently:true})
    const timeline=document.getElementById('timeline')
    function snapshot(tick) {
      timeline.value=String(tick)
      timeline.dispatchEvent(new Event('input',{bubbles:true}))
      window.advance()
      g.drawImage(source,0,0)
      return g.getImageData(0,0,target.width,target.height).data
    }
    const idle=snapshot(0),braking=snapshot(shift-1),reverse=snapshot(shift)
    let red=0,white=0
    for(let i=0;i<idle.length;i+=4) {
      if(braking[i]-idle[i]>25 && braking[i]>braking[i+1]+40) red++
      if(reverse[i+2]-braking[i+2]>25 && reverse[i+1]-braking[i+1]>25) white++
    }
    return {red,white,width:source.width,height:source.height,shift}
  },shift)
  if(process.env.ROUTE_SCREENSHOTS) {
    console.log(lights)
    await page.screenshot({path:'output/reverse-lamps-'+lights.width+'.png'})
  }
  assert.ok(lights.red>0 && lights.white>0,'Missing brake or reversing lights '+JSON.stringify(lights))
  return lights
}

export async function exerciseBays(page,base,id) {
  const combined=id==='koivula-practice'
  const last=combined?1:0
  const {by,text,click,language,ready,savedReplay}=await replayBrowser(page)
  await page.setViewportSize({width:1180,height:910})
  await page.goto(base)
  await ready()
  await language('en')
  await by('exercise').selectOption(id)
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await page.evaluate(()=>{
    window.advance()
    const get=id=>document.getElementById(id)
    const held=new Set()
    function key(code,on) {
      if(held.has(code)===on) return
      if(on) held.add(code)
      else held.delete(code)
      window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
    }
    for(let i=0;i<200 && get('review').hidden;i++) {
      const cue=get('description').textContent
      const action=cue.includes('select D')?'Digit8':cue.includes('select R')?'Digit6':
        cue.includes('selecting P')?'Digit5':cue.includes('mirror')?'Digit2':cue.includes('shoulder')?'KeyE':null
      const brake=!!action || cue.includes('Brake now')
      key('ArrowUp',!brake)
      key('ArrowDown',brake)
      if(action) key(action,true)
      window.advance(8)
      if(action) key(action,false)
    }
    for(const code of held) key(code,false)
    if(get('review').hidden) throw Error('Parking exercise unfinished. '+get('description').textContent)
  })
  assert.equal(await text('rule-events'),'')
  assert.match(await text('feedback-body'),combined?/yellow bay.*blue bay/:/reversed/i)
  await click('review')
  const markers=key=>by('junction-guide').locator('button[data-moment^="'+key+'-"]')
  async function jump(key,index=0) {
    const button=markers(key).nth(index)
    await button.evaluate(node=>node.click())
    await page.evaluate(()=>window.advance())
    assert.equal(await button.getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  assert.equal(await markers('brake').count(),last+1)
  let yellow=0
  if(combined) {
    const first=await jump('brake')
    yellow=await jump('stop')
    assert.ok(first<yellow)
    assert.match(await text('shared-reading'),/Yellow bay · Whole car inside the bay\nSince braking began/)
    assert.equal(await by('stop-bay').getAttribute('y'),'-15')
  } else {
    assert.doesNotMatch(await text('junction-moments'),/yellow/i)
    assert.match(await text('shared-reading'),/Blue bay · Until the whole car fits/)
  }
  const mirror=await jump('mirror-center')
  assert.match(await text('timestamp'),/Interior mirror/)
  assert.equal(await text('camera'),'Switch to overhead view')
  const shoulder=await jump('shoulder-right')
  assert.match(await text('timestamp'),/Over the right shoulder/)
  const shift=await jump('gear')
  assert.equal(await text('camera'),'Switch to driver view')
  assert.equal(await by('stop-origin').getAttribute('display'),'none')
  assert.equal(await by('stop-trace').getAttribute('d'),'')
  assert.equal(await by('stop-bay').getAttribute('y'),'1.5')
  if(!combined) await rearLights(page,shift)
  const reverseBrake=await jump('brake',last)
  const blue=await jump('stop',last)
  const parked=await jump('target')
  assert.ok(yellow<mirror && mirror<shoulder && shoulder<shift && shift<reverseBrake && reverseBrake<blue && blue<parked)
  assert.match(await text('shared-reading'),/Blue bay · Whole car inside the bay\nSince braking began · [\d.]+ m\nNearest line · [\d.]+ m/)
  assert.match(await by('stop-trace').getAttribute('d'),/^M.+ L/)
  assert.match(await by('parking-clearance').getAttribute('d'),/^M.+ L/)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:combined?'output/combined-practice.png':'output/reverse-bay.png'})
  await jump('gear')
  assert.equal(await by('parking-clearance').getAttribute('d'),'')
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await jump('stop',last),blue)
  assert.match(await text('shared-reading'),/Blå ruta · Hela bilen i rutan\nSedan inbromsningen började/)
  assert.match(await text('shared-reading'),/Avstånd till närmaste linje · \d,\d\d m/)
  if(combined) {
    assert.equal(await jump('stop'),yellow)
    assert.match(await text('shared-reading'),/Gul ruta · Hela bilen i rutan/)
    assert.equal(await by('stop-bay').getAttribute('y'),'-15')
  } else {
    assert.equal(await jump('gear'),shift)
    await rearLights(page,shift)
  }
  await checkBayView(page,combined)
}
