import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function riskTrackCoaching(page,base) {
  const {by,text,ready,click,language,seek,savedReplay,reload}=await replayBrowser(page)
  const keys={gas:'M',brake:'P',steerLeft:'J',steerRight:'L'}
  await page.setViewportSize({width:800,height:620})
  await page.goto(base+'?seed=fixed')
  await ready()
  await click('open-settings')
  await by('settings-language').selectOption('en')
  await by('graphics-quality').selectOption('low')
  await page.locator('#keyboard-panel summary').evaluate(n=>{if(!n.parentElement.open)n.click()})
  for(const [action,key] of Object.entries(keys))await by('binding-'+action).selectOption('Key'+key)
  await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
  await page.waitForFunction(()=>!document.getElementById('guided-mode').disabled &&
    document.getElementById('lesson').options.length>0,null,{polling:25})
  await click('guided-mode')
  await by('lesson-series').selectOption('risk')
  await by('lesson-language').selectOption('en')
  assert.equal(await by('lesson').inputValue(),'17')

  async function drive(corner) {
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    const phases=corner?['to the bend','Follow the right-hand bend','Straighten up']:
      ['Avoid the row of cones','rear of the car has cleared','Return to your original path','Continue through the last gate']
    const seen=await page.evaluate(({keys,phases,corner})=>{
      const el=id=>document.getElementById(id)
      const gl=document.querySelector('canvas').getContext('webgl2')
      const strip=el('road-caption'),action=strip.querySelector('.drive-action')
      const pending=[],held=new Set(),seen=new Set()
      function key(code,on) {
        if(held.has(code)===on)return
        if(on)held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      el('primary').click()
      window.advance()
      for(let i=0;i<440 && el('review').hidden;i++){
        const hint=el('description').textContent
        const cue=action.textContent
        if(strip.hidden || !cue || !hint.startsWith(cue))throw Error('Missing controls '+hint)
        if(i===0){
          const opening=el('instructor-remark').textContent
          const line=strip.querySelector('.caption-text').textContent
          if(!line || !opening.endsWith(line))
            throw Error('Missing opening '+opening+' '+strip.textContent)
          const box=action.getBoundingClientRect()
          if(!box.height || box.left<0 || box.right>innerWidth || box.bottom>innerHeight)
            throw Error('Controls outside the viewport')
        }
        for(const phase of phases)if(hint.includes(phase))seen.add(phase)
        const target=el('bend-speed')
        if(corner && hint.includes(phases[0])){
          if(target.hidden || !target.textContent.includes('15 km/h'))throw Error('Wrong speed '+target.textContent)
        }else if(!target.hidden)throw Error('Stale speed '+hint)
        // Sample only the on-road controls, then respond 200 ms later.
        pending.push(cue)
        const delayed=pending.length>2?pending.shift():''
        for(const letter of Object.values(keys))key('Key'+letter,delayed.includes('('+letter+')'))
        window.advance(6)
        if(i%24===0)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held)key(code,false)
      if(gl.isContextLost() || el('review').hidden)throw Error('Drive unfinished '+pending)
      return [...seen]
    },{keys,phases,corner})
    assert.deepEqual(seen,phases,await text('feedback-body'))
    assert.match(await text('feedback-body'),corner?/You stayed in your lane/:/You cleared the row of cones/)
    await click('review')
  }
  await drive(false)
  const steer=await seek('Avoidance manoeuvre started',/km\/h/)
  const first=await seek('Passed gate 1',/Passed gate 1/)
  const second=await seek('Passed gate 2',/Passed gate 2/)
  assert.ok(steer<first && first<second)
  await click('primary')
  await click('continue-lesson')
  await drive(true)
  const entry=await seek('Bend entry',/Bend entry/)
  const straight=await seek('Exit straight',/Exit straight/)
  assert.ok(entry<straight)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await seek('Kurvans början',/Kurvans början/),entry)
  assert.equal(await seek('Utfartssträckan började',/Utfartssträckan började/),straight)
  await reload()
  await page.waitForFunction(()=>!document.getElementById('solo-mode').disabled,null,{polling:25})
  await click('solo-mode')
  await by('exercise').selectOption('course-corner-ice')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  for(const [width,height] of [[1280,720],[800,620],[390,844]]){
    await page.setViewportSize({width,height})
    const layout=await page.evaluate(()=>new Promise(resolve=>{
      const observer=new ResizeObserver(()=>{
        observer.disconnect()
        window.advance()
        const rect=selector=>document.querySelector(selector).getBoundingClientRect()
        const action=rect('#road-caption .drive-action'),dash=rect('.instrument')
        resolve({left:action.left,right:action.right,bottom:action.bottom,top:action.top,dash:dash.top})
      })
      observer.observe(document.querySelector('.viewport > canvas'))
    }))
    assert.ok(layout.bottom>layout.top && layout.top>=0 && layout.left>=0 && layout.right<=width &&
      layout.bottom<=layout.dash,JSON.stringify({width,layout}))
  }
  for(const level of ['serious','off']){
    await click('primary')
    await click('open-settings')
    await page.locator('summary[data-media-text="instructor"]').evaluate(n=>{if(!n.parentElement.open)n.click()})
    await by('instructor-level').selectOption(level)
    await page.locator('#settings form[method=dialog] button').evaluate(n=>n.click())
    await click('primary')
    await page.evaluate(()=>window.advance(2))
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    assert.doesNotMatch(await text('description'),/\(P\)/)
    assert.ok(await by('bend-speed').isHidden())
  }
  return {steer,first,second,entry,straight}
}
