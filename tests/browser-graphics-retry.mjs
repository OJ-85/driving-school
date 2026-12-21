import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// A stationary car keeps the scene constant. Count real mirror draws per
// target over twelve simulation ticks, independent of host frame rate.
export default async function graphicsRetry(page,base) {
  const {by,click,ready}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype
    const bind=gl.bindFramebuffer,viewport=gl.viewport,clear=gl.clear
    const draws=new Map()
    let width,height,target
    gl.bindFramebuffer=function(type,buffer) {
      if(type!==this.READ_FRAMEBUFFER) target=buffer
      return bind.call(this,type,buffer)
    }
    gl.viewport=function(x,y,w,h) {
      width=w
      height=h
      return viewport.call(this,x,y,w,h)
    }
    gl.clear=function(mask) {
      if(target && (width===320 || width===160) && (mask&this.COLOR_BUFFER_BIT)) {
        if(!draws.has(target)) draws.set(target,{width,height,count:0})
        draws.get(target).count++
      }
      return clear.call(this,mask)
    }
    window.mirrorDraws=()=>{
      window.advance()
      draws.clear()
      for(let i=0;i<12;i++) window.advance()
      const canvas=document.querySelector('.viewport > canvas')
      return {ratio:canvas.width/canvas.clientWidth,mirrors:[...draws.values()].sort((a,b)=>a.height-b.height)}
    }
  })
  const close=()=>page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  const pref=()=>page.evaluate(()=>localStorage.getItem('ajovuoro.media'))
  const slow=()=>page.evaluate(()=>{for(let i=0;i<13;i++) window.advance(15)})
  const graphics=by('graphics-quality'),retry=by('graphics-retry')
  async function checkDraws(low,lightweight) {
    const {ratio,mirrors}=await page.evaluate(()=>window.mirrorDraws())
    assert.ok(Math.abs(ratio-(low ? .75 : 1))<.01,'Main canvas ratio '+ratio)
    const width=lightweight?160:320,count=lightweight?2:4
    assert.deepEqual(mirrors,[3.6,2.55,2.55].map(aspect=>({width,height:Math.round(width/aspect),count})))
  }
  async function checkControls(value,limited) {
    for(const [id,hint] of [['settings-mirrors','mirror-limit'],['mirror-quality','quick-mirror-limit']]) {
      assert.equal(await by(id).inputValue(),value)
      assert.equal(await by(id).getAttribute('aria-describedby'),limited?hint:null)
      assert.equal(await by(hint).evaluate(el=>el.hidden),!limited)
      assert.match(await by(id).locator('[value=standard]').textContent(),limited?/10 Hz$/:/20 Hz$/)
      assert.match(await by(id).locator('[value=low]').textContent(),/10 Hz$/)
    }
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await by('exercise').selectOption('course-start-stop')
  await click('open-settings')
  await graphics.selectOption('low')
  await checkControls('standard',true)
  assert.ok(await retry.isHidden())
  await graphics.selectOption('auto')
  await checkControls('standard',false)
  const saved=await pref()
  assert.equal(JSON.parse(saved).graphics,'auto')
  await close()
  await page.evaluate(()=>window.advance())
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await checkDraws(false,false)
  await slow()
  await checkDraws(true,true)
  await click('open-settings')
  assert.equal(await graphics.inputValue(),'auto')
  await page.setViewportSize({width:320,height:640})
  for(const [language,label] of [['fi','Kokeile tavallista kuvanlaatua uudelleen'],['sv','Prova standardkvalitet igen'],['en','Try standard graphics again']]) {
    await by('settings-language').selectOption(language)
    await checkControls('standard',true)
    assert.equal(await retry.innerText(),label)
    assert.match(await by('graphics-status').textContent(),/30/)
    assert.equal(await by('quick-mirror-limit').getAttribute('lang'),language)
    assert.ok(await by('settings').evaluate(el=>el.scrollWidth<=el.clientWidth),language)
  }
  await page.setViewportSize({width:800,height:620})
  await retry.focus()
  await page.keyboard.press('Enter')
  assert.ok(await retry.isHidden())
  assert.ok(await graphics.evaluate(el=>document.activeElement===el))
  assert.equal(await pref(),saved)
  await checkControls('standard',false)
  await close()
  await click('primary')
  await checkDraws(false,false)

  // A second slowdown still reduces the scene. The learner can keep
  // lightweight mirrors independently while retrying the main view.
  await slow()
  await checkDraws(true,true)
  await click('open-settings')
  await by('settings-mirrors').selectOption('low')
  await checkControls('low',true)
  const lightweight=await pref()
  await click('graphics-retry')
  await checkControls('low',false)
  assert.equal(await pref(),lightweight)
  await close()
  await click('primary')
  await checkDraws(false,true)
  await click('open-settings')
  await graphics.selectOption('low')
  await close()
  await by('mirror-quality').selectOption('standard')
  await checkControls('standard',true)
  await page.reload()
  await ready()
  await click('open-settings')
  assert.equal(await graphics.inputValue(),'low')
  assert.ok(await retry.isHidden())
  await checkControls('standard',true)
  await graphics.selectOption('standard')
  await checkControls('standard',false)
  return {languages:3,automaticReductions:2,standardHz:20,lowHz:10}
}
