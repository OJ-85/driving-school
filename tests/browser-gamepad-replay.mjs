import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function gamepadReplay(page,base) {
  const {by,text,ready,click,language,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const pad={index:0,id:'Replay pad',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    window.pad=pad
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad.connected ? pad : null]})
  })
  const press=(index,hold=false)=>page.evaluate(([n,hold])=>{
    window.pad.buttons[n]={pressed:true,value:1}
    window.advance()
    if(!hold) {
      window.pad.buttons[n]={pressed:false,value:0}
      window.advance()
    }
  },[index,hold])
  const draw=()=>page.evaluate(()=>window.advance())
  const mode=()=>by('drive-panel').getAttribute('data-mode')
  const tick=async()=>Number(await by('timeline').inputValue())
  const marked=key=>page.locator('[data-moment="'+key+'"]').getAttribute('aria-current')
  await page.setViewportSize({width:1280,height:840})
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await by('exercise').selectOption('koivula-right')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await draw()
  await press(0)
  assert.equal(await mode(),'drive')
  await page.evaluate(()=>{
    // At full analog throttle the cars narrowly miss. Use the collision run.
    for(const n of [2,7,14]) window.pad.buttons[n]={pressed:true,value:n===7?0.9:1}
    for(let i=0;i<100 && document.getElementById('review').hidden;i++)window.advance(8)
    window.advance()
    for(const n of [2,7,14]) window.pad.buttons[n]={pressed:false,value:0}
    window.advance()
  })
  assert.equal(await mode(),'result')
  assert.ok(await by('gamepad-result').isVisible())
  const grade=await text('area-grades')
  await press(2)
  assert.equal(await mode(),'replay')
  assert.match(await text('gamepad-replay'),/X play.*RB compare/)
  await press(12)
  const brake=await tick()
  assert.equal(await marked('braking'),'time')
  await press(14,true)
  const entry=await tick()
  assert.ok(entry<brake)
  assert.equal(await marked('entry'),'time')
  await page.evaluate(()=>{window.advance(8);window.pad.buttons[14]={pressed:false,value:0};window.advance()})
  assert.equal(await tick(),entry)
  await press(15)
  assert.equal(await tick(),brake)
  assert.match(await text('moment-status'),/Other car braked/)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/pad-replay.png'})
  await press(15)
  const crash=await tick()
  assert.equal(await marked('collision'),'time')
  assert.equal(await by('next-moment').getAttribute('aria-disabled'),'true')
  await press(15)
  assert.equal(await tick(),crash)
  await press(13)
  assert.ok(await tick()<crash)
  await press(13)
  assert.equal(await tick(),crash)
  await press(3)
  assert.ok(await by('junction-paths').isHidden())
  await press(5)
  assert.equal(await text('compare-junction'),'Back to your replay')
  await press(12)
  assert.equal(await tick(),0)
  assert.equal(await by('previous-moment').getAttribute('aria-disabled'),'true')
  await press(15)
  assert.equal(await tick(),1)
  await press(2)
  await page.evaluate(()=>{window.advance(8);window.pad.connected=false;window.advance()})
  const stopped=await tick()
  assert.ok(stopped>1)
  assert.ok(await by('gamepad-replay').isHidden())
  await page.evaluate(()=>{
    window.pad.connected=true
    window.pad.buttons[2]={pressed:true,value:1}
    window.advance(8)
    window.pad.buttons[2]={pressed:false,value:0}
    window.advance(8)
  })
  assert.equal(await tick(),stopped)
  await press(5)
  assert.equal(await tick(),crash)
  assert.ok(await by('junction-paths').isHidden())
  await click('open-issue')
  assert.ok(await page.locator('dialog[open]').count())
  await press(14)
  await press(1)
  assert.equal(await tick(),crash)
  assert.equal(await mode(),'replay')
  await page.locator('dialog[open]').evaluate(dialog=>dialog.close())
  await draw()
  await press(1)
  assert.equal(await mode(),'result')
  assert.equal(await text('area-grades'),grade)
  await language('sv')
  await savedReplay()
  await draw()
  assert.match(await text('gamepad-replay'),/spela/)
  assert.match(await text('previous-moment'),/Föregående/)
  await press(12)
  assert.equal(await tick(),brake)
  await press(15)
  assert.equal(await tick(),crash)
  assert.match(await text('moment-status'),/Kollision/)
  await press(0)
  await by('history').waitFor()
  await by('history').evaluate(dialog=>dialog.close())
  await draw()
  await press(0)
  await page.evaluate(()=>{
    window.pad.buttons[6]={pressed:true,value:1}
    for(let i=0;i<50;i++)window.advance(8)
    window.pad.buttons[6]={pressed:false,value:0}
    window.pad.buttons[7]={pressed:true,value:1}
    for(let i=0;i<100 && document.getElementById('review').hidden;i++)window.advance(8)
    window.pad.buttons[7]={pressed:false,value:0}
    window.advance()
  })
  assert.ok(await by('sample').isVisible())
  assert.match(await text('gamepad-result'),/Y Visa ett exempel/)
  await press(3)
  assert.equal(await text('title'),'Exempelkörning')
  await press(1)
  assert.equal(await mode(),'result')
  return {entry,brake,crash,stopped}
}
