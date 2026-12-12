import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'

// Generate standard gamepad inputs outside the browser. The production app receives only
// stick and pedal positions and must reconstruct the same route from the learner's selections.
async function controllerFrames(ends) {
  const {startKallio,stepKallio}=await tsImport('../src/sim/kallio.ts',import.meta.url)
  const {plannedRoute,routePoint}=await tsImport('../src/content/kallio-route-drive.ts',import.meta.url)
  const route=plannedRoute(ends),frames=[]
  let state=startKallio(ends)
  while (state.outcome==='driving' && state.tick<4000) {
    const target=routePoint(route,Math.min(route.length,state.along+7),1.75)
    const dx=target.x-state.x,dz=target.z-state.z
    const turn=Math.atan2(dx,-dz)-state.heading
    const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(turn),Math.hypot(dx,dz))/0.52))
    const stopAt=route.through ? Infinity : (route.bayStart+route.bayEnd)/2
    const gas=state.speed<4.2 && state.along<stopAt-0.8,brake=state.along>=stopAt-state.speed**2/13-0.4
    frames.push({axis:steer===0 ? 0 : Math.sign(steer)*0.12+steer*0.88,gas:Number(gas),brake:Number(brake)})
    for (let i=0;i<6 && state.outcome==='driving';i++)
      state=stepKallio(state,{steer,gas,brake,analog:true,look:0})
  }
  assert.equal(state.outcome,'finished')
  return {frames,ticks:state.tick}
}

export default async function plannedDrive(page,base) {
  const endpoints={from:'1525997449',to:'1525997444'}
  const {frames,ticks}=await controllerFrames(endpoints)
  await page.addInitScript(()=>{
    const pad={index:0,id:'Kallio test controller',connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    let time=0,queue=[]
    window.requestAnimationFrame=fn=>queue.push(fn)
    window.kallioFrame=(input)=>{
      if (input) { pad.axes[0]=input.axis; pad.buttons[7].value=input.gas; pad.buttons[6].value=input.brake }
      time+=100+0.000001
      const current=queue; queue=[]
      current.forEach(fn=>fn(time))
      return document.getElementById('description').textContent
    }
  })
  const click=id=>page.locator('#'+id).evaluate(el=>el.click())
  const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  await page.goto(base)
  await ready()
  await click('open-settings')
  await page.locator('#settings-language').selectOption('en')
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  await click('open-kallio-map')
  await page.locator('#kallio-planner:not([hidden]) summary').evaluate(el=>el.click())
  const start=page.locator('#kallio-from'),end=page.locator('#kallio-to'),drive=page.locator('#drive-kallio-route')
  await start.selectOption(endpoints.to); await end.selectOption(endpoints.from)
  assert.equal(await drive.isDisabled(),true)
  await start.selectOption('edge-36732490-5-0'); await end.selectOption('1525997447')
  assert.equal(await page.locator('#kallio-drawing [data-arrival="through"]').count(),1)
  assert.match(await page.locator('#kallio-directions').innerText(),/Drive between the blue finish markers/)
  await start.selectOption(endpoints.from); await end.selectOption(endpoints.to)
  assert.match(await page.locator('#kallio-info').innerText(),/132 m/)
  assert.equal(await page.locator('#kallio-drawing [data-arrival="bay"]').count(),1)
  assert.match(await page.locator('#kallio-directions').innerText(),/Stop in the green bay · 19 m to point B/)
  await click('drive-kallio-route')
  assert.match(await page.locator('#description').innerText(),/Agricolankatu.*→.*Suonionkatu/)
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  const seen=new Set()
  for (let i=0;i<frames.length;i+=25) {
    const lines=await page.evaluate(batch=>batch.map(frame=>window.kallioFrame(frame)),frames.slice(i,i+25))
    for (const line of lines) seen.add(line.split(' · ').slice(0,2).join(' · '))
  }
  assert.ok([...seen].some(line=>line.includes('Turn right · Neljäs linja')))
  assert.equal(await page.locator('#feedback-title').innerText(),'You reached your destination')
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await page.reload(); await ready()
  await click('open-history'); await click('history-replay')
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  assert.equal(Number(await page.locator('#timeline').getAttribute('max')),ticks)
  await page.locator('#timeline').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
  assert.match(await page.locator('#timestamp').innerText(),/You reached your destination/)
  assert.match(await page.locator('#feedback-body').textContent(),/Agricolankatu.*→.*Suonionkatu/)
  await page.reload(); await ready()
  await click('open-kallio-map')
  await page.locator('#kallio-planner:not([hidden]) summary').evaluate(el=>el.click())
  const shortRoute={from:'edge-36732490-5-0',to:'1525997447'}
  await start.selectOption(shortRoute.from); await end.selectOption(shortRoute.to)
  await click('drive-kallio-route')
  assert.match(await page.locator('#description').innerText(),/Drive between the blue finish markers/)
  const passage=await controllerFrames(shortRoute)
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  const passageCues=await page.evaluate(batch=>batch.map(frame=>window.kallioFrame(frame)),passage.frames)
  assert.ok(passageCues.some(line=>line.includes('Drive between the blue finish markers')))
  assert.equal(await page.locator('#feedback-title').innerText(),'You reached your destination')
  assert.doesNotMatch(await page.locator('#feedback-body').innerText(),/ · 0 km\/h$/)
  return {metres:132,turn:'right onto Neljäs linja',archivedTicks:ticks,throughTicks:passage.ticks}
}
