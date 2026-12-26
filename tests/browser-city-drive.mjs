import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'
import { budget } from './browser-kamppi-perf.mjs'
import { installKallioController, runControllerFrames } from './browser-kallio-planned.mjs'

// Opens a drive from the 3D area dialog, turns into Kirkkokatu without signalling and ends at the kerb.
// The finding must survive a reload and open in the replay.
export default async function cityDrive(page,base) {
  const id='helsinki-keskusta-senaatintori'
  const {driveCity}=await tsImport('./city-drive-controller.ts',import.meta.url)
  const {cityDriveHint}=await tsImport('../src/view/driving-speech.ts',import.meta.url)
  const tramCue='The tram ahead has stopped. Wait behind it'
  const click=name=>page.locator('#'+name).evaluate(el=>el.click())
  const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  await installKallioController(page)
  await page.setViewportSize({width:960,height:640})
  await page.goto(base)
  await ready()
  await click('open-settings')
  await page.locator('#settings-language').selectOption('en')
  await page.locator('#graphics-quality').selectOption('low')
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  await click('open-helsinki-view')
  const start=page.locator(`#helsinki-drives [data-drive="${id}"]`)
  await start.waitFor()
  assert.equal(await page.locator('#helsinki-drives button').count(),3)
  assert.equal(await start.innerText(),'Drive the route · Past Senate Square')
  await start.evaluate(el=>el.click())
  assert.equal(await page.locator('#helsinki-view').isVisible(),false)
  assert.equal(await page.locator('#title').innerText(),'Past Senate Square')
  assert.match(await page.locator('#description').innerText(),/The other traffic and the light timing/)
  assert.equal(await page.locator('#kallio-drive-credit').isVisible(),true)
  await page.locator('#primary:not([disabled])').evaluate(el=>el.click())
  // Frames only advance here, so ask for one until the district has loaded behind the drive.
  await page.evaluate(()=>{ window.idleFrames=0 })
  await page.waitForFunction(()=>{ window.idleFrames++; window.kallioFrame(); return Number(document.querySelector('main canvas').dataset.districtTiles)>0 },null,{polling:100,timeout:30_000})
  // The lights and trams ran on meanwhile, so plan the drive from here.
  // Whether the tram is still at its stop depends on the lights, so compare with the simulation.
  let tramWaits=false
  const {state,frames}=await driveCity(id,{until:s=>{ tramWaits ||= cityDriveHint(s,'en').includes(tramCue); return false },idle:await page.evaluate(()=>window.idleFrames),signal:false,offset:at=>at>385 ? 5 : 0})
  const batch=frames.map(({steer,gas,brake,check})=>({axis:steer===0 ? 0 : Math.sign(steer)*0.12+steer*0.88,gas:Number(gas),brake:Number(brake),check}))
  const cues=[],cost={calls:0,triangles:0}
  for (let i=0;i<batch.length;i+=50) {
    cues.push(...await runControllerFrames(page,batch.slice(i,i+50)))
    const {calls,triangles}=await page.locator('main canvas').first().evaluate(el=>({calls:Number(el.dataset.calls),triangles:Number(el.dataset.triangles)}))
    cost.calls=Math.max(cost.calls,calls)
    cost.triangles=Math.max(cost.triangles,triangles)
    if (process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/city-drive-'+i+'.png'})
  }
  assert.ok(cost.calls>20 && cost.calls<=budget.calls,'Draw calls on low graphics '+JSON.stringify(cost))
  assert.ok(cost.triangles<=budget.triangles,'Triangles on low graphics '+JSON.stringify(cost))
  assert.ok(cues.some(line=>line.includes('Pedestrian on the crossing')))
  assert.equal(cues.some(line=>line.includes(tramCue)),tramWaits,'Cue for the tram at its stop')
  assert.ok(cues.some(line=>/^Turn right · Kirkkokatu · \d+ m$/.test(line)))
  assert.equal(await page.locator('#feedback-title').innerText(),'The car left the carriageway')
  assert.equal(await page.locator('#rule-events li').count(),state.events.length)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await click('open-history')
  await page.locator('#saved-events button').filter({hasText:'Kirkkokatu'}).first().evaluate(el=>el.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  const shown=Number(await page.locator('#timeline').inputValue())
  assert.ok(Math.abs(shown-state.events[0].tick)<300,'Replay at '+shown+', finding at '+state.events[0].tick)
  assert.match(await page.locator('#junction-checks').textContent(),/Right side mirror.*before the turn.*Right indicator on Missing/)
  assert.equal(await page.locator('#city-drive-routes').getAttribute('display'),'inline')
  await page.evaluate(()=>window.kallioFrame())
  if (process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/city-drive-replay.png'})
  return {ticks:state.tick,cost}
}
