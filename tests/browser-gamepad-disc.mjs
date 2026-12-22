import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function gamepadDisc(page,base) {
  const {by,text,ready,language,seek,reload,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const pad={index:0,id:'Parking controller',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    window.pad=pad
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad.connected ? pad : null]})
  })
  const press=(button,count=1)=>page.evaluate(([button,count])=>{
    for(let i=0;i<count;i++){
      window.pad.buttons[button]={pressed:true,value:1}
      window.advance()
      window.pad.buttons[button]={pressed:false,value:0}
      window.advance()
    }
  },[button,count])
  const field=by('disc-time'), help=by('disc-pad'), clock=help.locator('output')
  const mode=()=>by('drive-panel').getAttribute('data-mode')
  async function park(locale,width,height) {
    await page.setViewportSize({width,height})
    await language(locale)
    await by('exercise').selectOption('koivula-parking-disc')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await page.evaluate(()=>window.advance())
    await press(0)
    assert.equal(await mode(),'drive')
    await approach()
  }
  async function approach() {
    // Signal, accelerate, steer in and straighten, stop and select P.
    await page.evaluate(()=>{
      const pad=window.pad
      const hold=(button,pressed)=>pad.buttons[button]={pressed,value:pressed?1:0}
      for(const [ticks,stick,gas,brake,button] of [
        [1,0,false,false,5],[7,0],[52,0,true],[12,.4,true],[20,0,true],[10,-.2,true],
        [70,0,true],[248,0],[90,0,false,true],[1,0,false,true,3],
      ]){
        pad.axes[0]=stick
        hold(7,!!gas)
        hold(6,!!brake)
        if(button) hold(button,true)
        for(let left=ticks;left>0;left-=8) window.advance(Math.min(left,8))
        if(button) hold(button,false)
      }
      hold(6,false)
      window.advance()
    })
    assert.ok(await help.isVisible(),await text('feedback-body')+' '+await text('description'))
    assert.equal(await field.inputValue(),'')
    assert.match(await text('disc-arrival'),/10[.:]17/)
    assert.equal(await help.locator('span').textContent(),await page.locator('[data-input-text="padDiscHelp"]').textContent())
    assert.ok(await by('disc-panel').evaluate(panel=>{
      const box=panel.getBoundingClientRect()
      const caption=document.getElementById('road-caption').getBoundingClientRect()
      return box.top>=0 && box.bottom<=innerHeight+1 && panel.scrollWidth<=panel.clientWidth &&
        panel.scrollHeight<=panel.clientHeight && (box.top>=caption.bottom || box.bottom<=caption.top)
    }),'Parking controls must fit and keep the driving caption readable')
  }
  await page.goto(base)
  await ready()
  await park('en',1100,740)
  await press(14)
  await press(13)
  assert.equal(await field.inputValue(),'23:59')
  await press(2)
  assert.equal(await field.inputValue(),'')
  await press(15,10)
  await press(12,17)
  assert.equal(await clock.textContent(),'10:17')
  await press(9)
  assert.equal(await mode(),'paused')
  assert.ok(await help.isHidden())
  await press(9)
  assert.equal(await mode(),'drive')
  assert.equal(await field.inputValue(),'10:17')
  await page.evaluate(()=>{
    window.pad.connected=false
    window.advance()
    window.pad.connected=true
    window.pad.buttons[0]={pressed:true,value:1}
    window.advance()
    window.pad.buttons[0]={pressed:false,value:0}
    window.advance()
  })
  assert.equal(await mode(),'paused')
  await press(0)
  assert.equal(await mode(),'drive')
  assert.equal(await field.inputValue(),'10:17')
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/disc-en.png'})
  await press(0)
  assert.equal(await mode(),'result')
  assert.equal(await text('feedback-title'),'Parking completed')
  assert.match(await text('feedback-body'),/10:17.*10:17/)
  await press(2)
  assert.equal(await mode(),'replay')
  const parked=await seek('P selected',/P · E2 Parking · Arrival 10:17/)
  const shown=await seek('Parking disc 10:17',/Parking disc 10:17/)
  assert.ok(parked<shown)
  assert.ok(await by('disc-panel').isHidden())
  await press(1)
  await savedReplay()
  assert.equal(await seek('Parking disc 10:17',/Parking disc 10:17/),shown)
  await reload()

  await park('sv',320,640)
  await field.fill('10:28')
  await press(12)
  assert.equal(await clock.textContent(),'10:29')
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/disc-sv.png'})
  await press(0)
  assert.equal(await mode(),'result')
  assert.match(await text('feedback-body'),/10:17.*10:29/)
  assert.equal(await by('rule-events').locator('li').count(),1)
  await reload()

  await park('fi',800,620)
  await press(15)
  assert.equal(await clock.textContent(),'01.00')
  await press(9)
  await press(13)
  await press(13)
  assert.ok(await by('restart-drive').evaluate(node=>node===document.activeElement))
  await press(2)
  assert.equal(await mode(),'drive')
  await approach()
  await press(12)
  await press(2)
  assert.equal(await field.inputValue(),'')
  await press(0)
  assert.equal(await mode(),'result')
  assert.equal(await by('rule-events').locator('li').count(),1)
  return {parked,shown,languages:3,reconnected:true,archived:true,wrong:true,empty:true}
}
