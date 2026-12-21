import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// Count submissions independently of the GPU speed. The canvas counters
// cover the main view only, so observe shadows and mirror targets separately.
export default async function sceneryBatches(page,base) {
  const {by,click,ready}=await replayBrowser(page)
  await page.setViewportSize({width:1280,height:800})
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype
    const mirrors=new Map()
    let width,height,target,shadows=0,links=0
    for(const name of ['bindFramebuffer','viewport','drawArrays','drawElements','linkProgram']) {
      const original=gl[name]
      gl[name]=function(...args) {
        if(name==='viewport') {
          width=args[2]
          height=args[3]
        } else if(name==='bindFramebuffer') {
          if(args[0]!==this.READ_FRAMEBUFFER) target=args[1]
        } else if(name==='linkProgram') links++
        else if(target && width===2048 && height===2048) shadows++
        else if(target && width===320 && (height===125 || height===89))
          mirrors.set(target,(mirrors.get(target)??0)+1)
        return original.apply(this,args)
      }
    }
    window.scenerySample=()=>{
      window.advance()
      mirrors.clear()
      shadows=links=0
      window.advance(6)
      const {calls,triangles}=document.querySelector('.viewport > canvas').dataset
      return {main:Number(calls),triangles:Number(triangles),shadows,mirrors:[...mirrors.values()]}
    }
    window.courseSample=()=>{
      const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      key('ArrowDown',true)
      key('Digit8',true)
      window.advance()
      key('Digit8',false)
      key('ArrowDown',false)
      key('ArrowUp',true)
      const speed=()=>Number(document.querySelector('#speed').textContent)
      for(let i=0;i<30 && speed()<12;i++) window.advance(6)
      key('ArrowUp',false)
      for(let i=0;i<50;i++) window.advance(6)
      return {speed:speed(),links}
    }
  })
  const results={}
  for(const [id,main,triangles,shadows,mirrors] of [
    ['course-start-stop',23,6000,14,44],
    ['koivula-school-zone',53,15000,37,48],
    ['koivula-rural-tour',68,17500,21,74],
  ]) {
    await page.goto(base+'?seed=fixed')
    await ready()
    await by('exercise').selectOption(id)
    await click('open-settings')
    await by('graphics-quality').selectOption('standard')
    await by('settings-mirrors').selectOption('standard')
    await page.locator('#settings form[method=dialog] button').evaluate(button=>button.click())
    await page.evaluate(()=>window.advance())
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const sample=await page.evaluate(()=>window.scenerySample())
    const message=id+' '+JSON.stringify(sample)
    assert.ok(sample.main>0 && sample.main<=main && sample.triangles>=triangles,message)
    assert.ok(sample.shadows>0 && sample.shadows<=shadows,message)
    assert.equal(sample.mirrors.length,3,message)
    assert.ok(sample.mirrors.reduce((sum,n)=>sum+n,0)<=mirrors,message)
    if(id==='course-start-stop') {
      sample.drive=await page.evaluate(()=>window.courseSample())
      assert.ok(sample.drive.speed>0,'Car must move past the bay markings')
      assert.equal(sample.drive.links,0,'Unexpected shader compilation after launch')
    }
    results[id]=sample
  }
  return results
}
