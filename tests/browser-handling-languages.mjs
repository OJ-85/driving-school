import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function handlingLanguages(page,base) {
  const {by,click,text,ready,language,seek,reload,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>localStorage.setItem('ajovuoro.key-bindings',JSON.stringify({version:1,keys:{'mirror-left':'Space'}})))
  const button=action=>page.locator('[data-cabin="'+action+'"]')
  async function start(id) {
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    assert.match(await text('environment'),/Closed practice course|Avstängd övningsbana/)
    assert.equal(await page.locator('canvas').first().getAttribute('aria-label'),await text('title'))
    await click('primary')
    await page.evaluate(()=>window.advance())
  }
  async function act(action) {
    await button(action).evaluate(node=>{node.click(); window.advance()})
  }
  async function look(code) {
    await page.evaluate(code=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
      window.advance()
      window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
    },code)
  }
  await page.goto(base)
  await ready()
  await language('en')
  await start('course-inspection')
  assert.match(await text('cabin-mirrors'),/left \(Space\)/)
  await act('door')
  await act('seat-low')
  await look('Space')
  await act('seat-high')
  assert.match(await text('cabin-mirrors'),/left \(Space\)/)
  await act('belt')
  for (const code of ['Space','Digit2','Digit3']) await look(code)
  assert.equal(await text('cabin-mirrors'),'All three mirrors checked.')
  await act('finish')
  assert.match(await text('feedback-body'),/You adjusted the seat/)
  await click('review')
  const reset=await seek('Check the mirrors again',/Seat height · High/)
  assert.equal(await button('seat-high').getAttribute('aria-pressed'),'true')
  assert.equal(await button('seat-high').isDisabled(),true,'Saved seat adjustment must be read-only')
  const complete=await seek('All three mirrors checked',/Right side mirror/)
  assert.ok(reset<complete)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await seek('Kontrollera speglarna igen',/Sitthöjd · Hög/),reset)
  assert.equal(await seek('Alla tre speglar kontrollerade',/Höger sidospegel/),complete)

  await reload()
  await start('course-safe-exit')
  assert.match(await text('exit-checks'),/Vänster sidospegel \(Mellanslag\)/)
  await act('parking-brake')
  await act('stop-engine')
  await look('Space')
  assert.match(await text('exit-traffic'),/cyklist närma sig/)
  await page.evaluate(()=>{for(let i=0;i<41;i++)window.advance(8)})
  await look('Space')
  await look('KeyQ')
  assert.match(await text('exit-traffic'),/Ingen trafik/)
  await act('open-driver-door')
  await act('leave-vehicle')
  assert.equal(await text('feedback-title'),'Du lämnade bilen')
  await click('review')
  const moment=key=>page.locator('#junction-guide [data-moment="'+key+'"]')
  const jump=async key=>{
    await moment(key).evaluate(node=>{node.click();window.advance()})
    assert.equal(await moment(key).getAttribute('aria-current'),'time')
    return Number(await by('timeline').inputValue())
  }
  assert.equal(await text('junction-guide-title'),'Blickar innan dörren öppnades')
  assert.match(await moment('mirror-left').textContent(),/Vänster sidospegel/)
  const mirror=await jump('mirror-left'),shoulder=await jump('shoulder-left')
  assert.equal(shoulder,mirror+1)
  assert.match(await by('exit-swing').getAttribute('d'),/^M0 0 V/)
  assert.equal(await by('course-routes').getAttribute('display'),'inline')
  assert.equal(await by('junction-paths').isVisible(),true)
  await click('show-paths')
  await page.evaluate(()=>window.advance())
  assert.equal(await by('junction-paths').isVisible(),false)
  await click('show-paths')
  await page.evaluate(()=>window.advance())
  assert.equal(await by('junction-paths').isVisible(),true)
  const off=await seek('Motorn avstängd',/Motorn avstängd/)
  const clear=await seek('Cyklisten passerade dörren',/Cyklisten passerade dörren/)
  const door=await seek('Förardörren öppnades',/Förardörren öppnades/)
  assert.ok(off<clear && clear<door)
  await click('primary')
  await language('en')
  await savedReplay()
  assert.equal(await text('junction-guide-title'),'Checks before opening the door')
  assert.equal(await jump('mirror-left'),mirror)
  assert.equal(await jump('shoulder-left'),shoulder)
  assert.equal(await jump('bike'),clear)
  assert.equal(await text('shared-reading'),'Cyclist passed the door')
  assert.equal(await jump('door'),door)
  assert.equal(door,shoulder+1)
  if(process.env.ROUTE_SCREENSHOTS){
    await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'center'}))
    await page.screenshot({path:'output/exit-guide.png'})
  }
  assert.equal(await seek('Engine off',/Engine off/),off)
  assert.equal(await seek('Cyclist passed the door',/Cyclist passed the door/),clear)
  assert.equal(await seek('Driver’s door opened',/Driver’s door opened/),door)
  assert.equal(await button('leave-vehicle').textContent(),'Get out and close the door')
  assert.equal(await button('leave-vehicle').isDisabled(),true,'Saved exit must be read-only')

  async function drive(id,skipShoulder=false) {
    await reload()
    await start(id)
    if (id==='course-reverse') {
      await look('Digit2')
      if (!skipShoulder) await look('KeyE')
    }
    await page.evaluate(({id,skipShoulder})=>{
      const get=id=>document.getElementById(id)
      const held=new Set()
      function key(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      function pedal(gas,ticks) {
        key('ArrowDown',!gas)
        key('ArrowUp',gas)
        for(let i=0;i<ticks && get('review').hidden;i+=8) window.advance(Math.min(8,ticks-i))
      }
      function shift(code) {
        key('ArrowDown',true)
        key(code,true)
        window.advance()
        key(code,false)
        key('ArrowDown',false)
      }
      if (id!=='course-reverse') shift('Digit8')
      if (id==='course-steering') {
        for(let i=0;i<160 && get('review').hidden;i++) {
          const cue=get('description').textContent
          const brake=/\b[01] m to the centre/.test(cue)
          key('KeyA',cue.includes('(A)'))
          key('KeyD',cue.includes('(D)'))
          key('ArrowDown',brake)
          key('ArrowUp',!brake && Number(get('speed').textContent)<9)
          window.advance(8)
        }
      } else {
        if (id!=='course-reverse') {
          pedal(true,284)
          pedal(false,86)
          if(id==='koivula-practice') {
            for(const [code,expected] of [['Digit2','mirror'],['KeyE','shoulder']]) {
              const cue=get('description').textContent
              if(!cue.includes(expected)) throw Error('Expected '+expected+' after the yellow stop, got '+cue)
              if(skipShoulder && code==='KeyE') break
              key(code,true)
              window.advance()
              key(code,false)
            }
          }
        }
        if (id!=='course-start-stop') {
          shift('Digit6')
          pedal(true,id==='course-reverse'?398:413)
          pedal(false,40)
          shift('Digit5')
        }
      }
      for(const code of held) key(code,false)
      if (get('review').hidden) throw Error(id+' incomplete '+get('description').textContent)
    },{id,skipShoulder})
    if (skipShoulder) assert.match(await text('rule-events'),/Shoulder check missed/)
    else assert.equal(await text('rule-events'),'')
  }
  await drive('course-start-stop')
  assert.match(await text('feedback-body'),/inside the target bay/)
  await click('review')
  assert.equal(await text('junction-guide-title'),'Braking and stopping')
  const brake=await seek('Braking started',/D · [\d.]+ km\/h/)
  assert.equal(await by('stopping-routes').getAttribute('display'),'inline')
  assert.match(await text('shared-reading'),/Since braking began/)
  assert.ok(brake<await seek('Stopped in the target bay',/D · 0 km\/h/))
  assert.match(await text('shared-reading'),/Whole car inside the bay/)
  await drive('course-steering')
  await click('review')
  assert.equal(await by('stopping-routes').getAttribute('display'),'none')
  assert.ok(await seek('Passed gate 1',/Passed gate 1/)<await seek('Passed gate 2',/Passed gate 2/))
  await drive('course-reverse')
  await click('review')
  assert.ok(await seek('Over the right shoulder',/Over the right shoulder/)<await seek('Reversing started',/R · /))
  await drive('koivula-practice')
  assert.match(await text('feedback-body'),/yellow bay.*blue bay/)
  await click('review')
  const yellow=await seek('Stopped in the yellow bay',/D · 0 km\/h/)
  const blue=await seek('Whole car inside the blue bay',/R · /)
  assert.ok(yellow<blue && blue<await seek('P selected',/P · 0 km\/h/))
  await click('primary')
  await language('sv')
  assert.match(await text('feedback-body'),/gula rutan.*blå/)
  await savedReplay()
  assert.equal(await seek('Stopp i den gula rutan',/D · 0 km\/h/),yellow)
  assert.equal(await seek('Hela bilen i den blå rutan',/R · /),blue)

  await language('en')
  await drive('koivula-practice',true)
  assert.equal(await text('feedback-body'),'Shoulder check missed.')
  assert.match(await text('feedback-tip'),/look over your shoulder/)
  await click('review')
  const unchecked=await seek('Reversing started',/Shoulder check missed/)
  await click('primary')
  await language('sv')
  assert.equal(await text('feedback-body'),'Blick över axeln saknades.')
  await savedReplay()
  assert.equal(await seek('Backningen började',/Blick över axeln saknades/),unchecked)

  await language('en')
  await drive('course-reverse',true)
  assert.equal(await text('feedback-body'),'Shoulder check missed.')
  await click('review')
  const missed=await seek('Reversing started',/Shoulder check missed/)
  await click('primary')
  await language('sv')
  assert.equal(await text('feedback-body'),'Blick över axeln saknades.')
  await savedReplay()
  assert.equal(await seek('Backningen började',/Blick över axeln saknades/),missed)
}
