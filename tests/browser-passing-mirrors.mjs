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
    // Software WebGL queues every frame of the manual clock. Drain it now and then,
    // so that minutes of drawing never stand in front of the next check.
    let advanced=0
    window.advanceDrained=ticks=>{
      window.advance(ticks)
      if(++advanced%10) return
      const context=document.querySelector('.viewport > canvas').getContext('webgl2')
      if(!context.isContextLost()) context.readPixels(0,0,1,1,context.RGBA,context.UNSIGNED_BYTE,new Uint8Array(4))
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
    // Drain queued frames before navigating away from this WebGL context.
    // The manual clock can otherwise get far ahead of a software renderer.
    await page.evaluate(()=>{
      const gl=document.querySelector('.viewport > canvas').getContext('webgl2')
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      if(gl.isContextLost()) throw Error('Lost mirror render context')
    })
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
    for(let i=0;i<60;i++) window.advanceDrained(6)
    return window.mirrorSample()
  })
  assert.deepEqual([approach.limit,gate.limit],[40,30])
  const school=await check(approach,gate)

  // Start cold on Metsätie. Dip the lights for the meeting, then return
  // to main beam and report the pedestrian after the oncoming car passes.
  await startDrive('metsatie-night-meeting')
  const [dipped,clear]=await page.evaluate(()=>{
    const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
    const press=code=>{
      key(code,true)
      window.advance()
      key(code,false)
      window.advance()
    }
    const beam=()=>document.getElementById('beam').textContent
    window.advance()
    key('ArrowUp',true)
    press('KeyH')
    for(let i=0;i<5;i++) window.advanceDrained(6)
    const start=structuredClone({...window.mirrorSample(),beam:beam()})
    for(let i=0;i<95;i++) window.advanceDrained(6)
    press('KeyH')
    press('KeyF')
    for(let i=0;i<47;i++) window.advanceDrained(6)
    key('ArrowUp',false)
    return [start,{...window.mirrorSample(),beam:beam()}]
  })
  assert.deepEqual([dipped.beam,clear.beam],['Lähivalot','Kaukovalot'])
  assert.match(await by('description').textContent(),/Jalankulkija havaittu/)
  assert.equal(await by('drive-panel').getAttribute('data-mode'),'drive')
  const night=await check(dipped,clear)

  // The seeded oncoming car enters the side mirror near 70 metres.
  await startDrive('koivula-rural-tour')
  async function driveTo(goal) {
    return page.evaluate(goal=>{
      for(let i=0;i<100;i++) {
        window.advanceDrained(6)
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
      window.advanceDrained(8)
      const frame=window.mirrorSample()
      if(!first && frame.metres>=5) first=structuredClone(frame)
      if(frame.metres>=95) return [first,frame]
    }
    throw Error('Exam did not reach 95 m: '+get('title').textContent)
  })
  assert.equal(await by('drive-panel').getAttribute('data-mode'),'drive')
  assert.ok(leaving.metres<9)
  return {school,night,rural,exam:await check(leaving,passed),metres:passed.metres}
}
