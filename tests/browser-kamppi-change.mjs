import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'
import { beginStationDrive } from './browser-kamppi-crossings.mjs'
import { runControllerFrames } from './browser-kallio-planned.mjs'

export default async function changeDrive(page,base) {
  const {laneChangeDrive}=await tsImport('./kamppi-controller.ts',import.meta.url)
  const {state,frames}=await laneChangeDrive()
  assert.equal(state.outcome,'finished')
  await page.emulateMedia({reducedMotion:'reduce'})
  const {input,click,ready}=await beginStationDrive(page,base,frames,{
    id:'change',start:'Practise changing lanes',title:'Changing lanes on Kaivokatu',other:'Car approaching from behind on the right',
  })
  const cues=[]
  let a=0
  for (const b of [3,20,60,172,184,220,250,input.length]) {
    cues.push(...await runControllerFrames(page,input.slice(a,b)))
    if (process.env.STATION_SCREENSHOTS) await page.screenshot({path:'output/change-'+b+'.png'})
    a=b
  }
  for (const label of ['Let the car on your right pass','Check right mirror and blind spot','Move right when there is room','Keep right and signal right'])
    assert.ok(cues.some(line=>line.includes(label)),label)
  assert.equal(await page.locator('#feedback-title').innerText(),'You reached Asema-aukio')
  assert.equal(await page.locator('#rule-events li').count(),0)
  await page.locator('#history-save-status').waitFor({state:'hidden'})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await click('open-history')
  await page.locator('#history-replay').waitFor()
  await click('history-replay')
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  const jump=async label=>{
    const option=page.locator('#observations option').filter({hasText:label}).first()
    await page.locator('#observations').selectOption(await option.getAttribute('value'))
    assert.ok((await page.locator('#timestamp').innerText()).includes(label),label)
    return Number(await page.locator('#timeline').inputValue())
  }
  const passed=await jump('Other car passed')
  const signal=await jump('Right indicator on')
  const start=await jump('Right lane change started')
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(await page.locator('#junction-paths').isVisible(),true)
  assert.equal(await page.locator('#junction-checks button').count(),4)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/kamppi-change.png'})
  await page.locator('#junction-checks [data-moment^="shoulder-"]').evaluate(button=>button.click())
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(await page.locator('#junction-paths').isVisible(),false)
  assert.ok(Number(await page.locator('#timeline').inputValue())<start)
  const settled=await jump('Lane change complete')
  assert.equal(await jump('Indicator off'),settled)
  assert.equal(await page.locator('#observations option').filter({hasText:'Right indicator on'}).count(),2)
  assert.ok(passed>0 && passed<signal && signal<start && start<settled && settled<state.tick)
  return {passed,signal,start,settled,finish:state.tick}
}
