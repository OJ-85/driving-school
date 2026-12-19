import assert from 'node:assert/strict'
import {tsImport} from 'tsx/esm/api'
import {beginStationDrive} from './browser-kamppi-crossings.mjs'
import {runControllerFrames} from './browser-kallio-planned.mjs'

export default async function stationSignals(page,base) {
  // One route crosses two lines on amber. Only the last crossing is avoidable.
  const {stationDrive}=await tsImport('./kamppi-controller.ts',import.meta.url)
  const {state,frames}=stationDrive({departAt:660,skipLight:2})
  assert.deepEqual(state.events.map(e=>e.rule),['amberLight'])
  const {input,click,ready}=await beginStationDrive(page,base,frames,{
    id:'station',start:'Drive to Asema-aukio',title:'From Kaivokatu to Asema-aukio',other:'',
  })
  await page.setViewportSize({width:720,height:480})
  await runControllerFrames(page,input)
  await page.setViewportSize({width:1100,height:720})
  const phase=page.locator('#junction-phase'),timeline=page.locator('#timeline')
  await page.locator('#rule-events li').first().waitFor({state:'attached'})
  assert.equal(await page.locator('#rule-events li').count(),1)
  assert.match(await page.locator('#rule-events').textContent(),/Stop line crossed on amber · Asema-aukio/)
  await click('review')
  async function jump(kind,tick) {
    await page.locator('#junction-moments [data-moment="'+kind+'-'+tick+'"]').evaluate(el=>el.click())
    await page.evaluate(()=>window.kallioFrame())
    assert.equal(Number(await timeline.inputValue()),tick)
    assert.equal(await page.locator('#station-line').getAttribute('stroke'),'#ffcb61')
    return phase.textContent()
  }
  const first=await jump('light',1800)
  assert.match(first,/just before amber 6\.1 m .*game 8\.4 m/)
  assert.match(await jump('line',1867),/6\.1 m .*game 8\.4 m .*accepted the crossing/)
  const last=await jump('light',2160)
  assert.match(last,/just before amber 10\.1 m .*game 8\.2 m/)
  const fault=state.events[0].tick
  assert.match(await jump('line',fault),/10\.1 m .*game 8\.2 m .*marked this crossing as an error/)
  await click('primary')
  await click('open-settings')
  await page.locator('#settings-language').selectOption('sv')
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  await page.locator('#history-save-status').waitFor({state:'hidden'})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await click('open-history')
  await page.locator('#saved-events button').filter({hasText:'Stationsplatsen'}).first().evaluate(el=>el.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(Number(await timeline.inputValue()),fault)
  assert.equal(await page.locator('#station-line').getAttribute('stroke'),'#ffcb61')
  assert.match(await page.locator('#station-line').getAttribute('d'),/^M.+ L/)
  assert.equal(await page.locator('#kamppi-routes').getAttribute('display'),'inline')
  assert.match(await phase.textContent(),/precis före gult 10,1 m .*spelet 8,2 m .*registrerade passagen som ett fel/)
  if(process.env.STATION_SCREENSHOTS) await page.screenshot({path:'output/kamppi-amber.png'})
  assert.match(await jump('line',1867),/6,1 m .*spelet 8,4 m .*godkände passagen/)
  return {accepted:1867,fault}
}
