import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// Check late shader links independently of the test GPU's speed. Start
// each road with a new WebGL context to avoid reusing the other's programs.
export default async function passingMirrors(page,base) {
  const {by,click,ready}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype
    const link=gl.linkProgram,viewport=gl.viewport,clear=gl.clear
    const updates=[0,0],links=[]
    let width=0,height=0
    gl.viewport=function(x,y,w,h) {
      width=w
      height=h
      return viewport.call(this,x,y,w,h)
    }
    gl.clear=function(mask) {
      if(width===320 && (mask&this.COLOR_BUFFER_BIT)) {
        if(height===125) updates[0]++
        if(height===89) updates[1]++
      }
      return clear.call(this,mask)
    }
    gl.linkProgram=function(program) {
      if(width===320 && (height===125 || height===89)) {
        const trip=document.querySelector('#trip')
        links.push(trip.hidden ? document.querySelector('#speed').textContent+' km/h' : trip.textContent)
      }
      return link.call(this,program)
    }
    window.mirrorSample=()=>({links,updates,metres:parseInt(document.querySelector('#trip').textContent),
      limit:Number(document.querySelector('#speed-limit').textContent)})
  })
  await page.setViewportSize({width:960,height:680})
  async function startDrive(exercise) {
    await page.goto(base+'?seed=fixed')
    await ready()
    if(exercise==='koivula-exam-route') await click('exam-mode')
    else await by('exercise').selectOption(exercise)
    await click('open-settings')
    await by('graphics-quality').selectOption('standard')
    await by('settings-mirrors').selectOption('standard')
    await page.locator('#settings form[method=dialog] button').evaluate(button=>button.click())
    await page.evaluate(()=>window.advance())
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
  }
  async function check(start,end) {
    for(const id of ['mirror-left','mirror-right','mirror-center']) assert.ok(await by(id).isVisible(),id)
    const [sides,centre]=end.updates.map((count,i)=>count-start.updates[i])
    assert.ok(centre>=40 && sides===2*centre,'Missing mirror renders '+JSON.stringify({sides,centre}))
    const late=end.links.slice(start.links.length)
    assert.deepEqual(late,[],'Unexpected mirror shader links at '+late.join(', '))
    return {centre,sides,lateLinks:late.length}
  }
  await startDrive('koivula-school-zone')
  const approach=await page.evaluate(()=>{window.advance(6);return window.mirrorSample()})
  const gate=await page.evaluate(()=>{
    for(let i=0;i<60;i++) window.advance(6)
    return window.mirrorSample()
  })
  assert.deepEqual([approach.limit,gate.limit],[40,30])
  const school=await check(approach,gate)

  // The seeded oncoming car enters the side mirror near 70 metres.
  await startDrive('koivula-rural-tour')
  async function driveTo(goal) {
    return page.evaluate(goal=>{
      for(let i=0;i<100;i++) {
        window.advance(6)
        const sample=window.mirrorSample()
        if(sample.metres>=goal) return sample
      }
      throw Error('Drive did not reach '+goal+' m')
    },goal)
  }
  const start=await driveTo(20)
  const end=await driveTo(100)
  const rural=await check(start,end)

  // Use the short exam's tyre inspection and its actual road stage. Advance
  // at most eight ticks per render, keeping the pedestrian clear of the car.
  await page.addInitScript(()=>{
    const random=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=array=>array instanceof Uint32Array && array.length===1 ? array.fill(0) : random(array)
  })
  await startDrive('koivula-exam-route')
  assert.equal(await by('exam-format').inputValue(),'short')
  await page.evaluate(()=>{
    window.advance()
    for(const action of ['inspect-component','approve-component','finish']){
      document.querySelector('[data-cabin="'+action+'"]').click()
      window.advance()
    }
  })
  assert.equal(await by('title').textContent(),'Koivulan koereitti')
  await click('primary')
  const [leaving,passed]=await page.evaluate(()=>{
    const get=id=>document.getElementById(id)
    let held=false,first
    for(let i=0;i<220;i++){
      const down=Number(get('speed').textContent)<16
      if(down!==held){
        window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'ArrowUp',bubbles:true}))
        held=down
      }
      window.advance(8)
      const frame=window.mirrorSample()
      if(!first && frame.metres>=5) first=structuredClone(frame)
      if(frame.metres>=95) return [first,frame]
    }
    throw Error('Exam did not reach 95 m: '+get('title').textContent)
  })
  assert.equal(await by('drive-panel').getAttribute('data-mode'),'drive')
  assert.ok(leaving.metres<9)
  return {school,rural,exam:await check(leaving,passed),metres:passed.metres}
}
