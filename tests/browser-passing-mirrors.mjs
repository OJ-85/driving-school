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
      if(width===320 && (height===125 || height===89)) links.push(document.querySelector('#speed')?.textContent)
      return link.call(this,program)
    }
    window.mirrorSample=()=>({links,updates,metres:parseInt(document.querySelector('#trip').textContent),
      limit:Number(document.querySelector('#speed-limit').textContent)})
  })
  await page.setViewportSize({width:960,height:680})
  async function startDrive(exercise) {
    await page.goto(base+'?seed=fixed')
    await ready()
    await by('exercise').selectOption(exercise)
    await click('open-settings')
    await by('graphics-quality').selectOption('standard')
    await by('settings-mirrors').selectOption('standard')
    await page.locator('#settings form[method=dialog] button').evaluate(button=>button.click())
    await page.evaluate(()=>window.advance())
    await click('primary')
  }
  async function check(start,end) {
    for(const id of ['mirror-left','mirror-right','mirror-center']) assert.ok(await by(id).isVisible(),id)
    const [sides,centre]=end.updates.map((count,i)=>count-start.updates[i])
    assert.ok(centre>=40 && sides===2*centre,'Missing mirror renders '+JSON.stringify({sides,centre}))
    const late=end.links.slice(start.links.length)
    assert.deepEqual(late,[],'Unexpected mirror shader links at speeds '+late.join(', '))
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
  return {school,rural:await check(start,end),metres:end.metres}
}
