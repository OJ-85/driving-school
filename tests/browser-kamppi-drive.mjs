import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'
import { installKallioController } from './browser-kallio-planned.mjs'

// The simulated clock can submit minutes of WebGL work in seconds. Wait for a rendered
// pixel after each batch so that page.reload never has to drain the entire drive.
export async function runStationFrames(page,inputs) {
  const cues=[]
  for (let i=0;i<inputs.length;i+=25) {
    const lines=await page.evaluate(batch=>{
      const result=batch.map(frame=>window.kallioFrame(frame))
      const gl=document.querySelector('canvas').getContext('webgl2')
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      if (gl.isContextLost()) throw Error('WebGL context lost during the Kaivokatu drive')
      return result
    },inputs.slice(i,i+25))
    cues.push(...lines)
  }
  return cues
}

export default async function stationPractice(page,base) {
  const {stationDrive}=await tsImport('./kamppi-controller.ts',import.meta.url)
  const {state,frames}=stationDrive({ignoreLights:true})
  const batch=frames.map(({steer,gas,brake,signal})=>({axis:steer===0 ? 0 : Math.sign(steer)*0.12+steer*0.88,gas:Number(gas),brake:Number(brake),signal}))
  const click=id=>page.locator('#'+id).evaluate(el=>el.click())
  const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  await installKallioController(page)
  await page.setViewportSize({width:960,height:640})
  await page.goto(base)
  await ready()
  await click('open-settings')
  await page.locator('#settings-language').selectOption('en')
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  await click('open-kamppi-map')
  await page.locator('#kamppi-planner summary').evaluate(el=>el.click())
  await page.waitForFunction(()=>!document.getElementById('kamppi-directions').hidden,null,{polling:25})
  await click('kamppi-station-route')
  assert.match(await page.locator('#kamppi-directions').innerText(),/Keep right onto Asema-aukio/)
  await click('drive-kamppi-station')
  assert.equal(await page.locator('#title').innerText(),'From Kaivokatu to Asema-aukio')
  assert.equal(await page.locator('#conditions').innerText(),'Summer · dry road')
  assert.match(await page.locator('#description').innerText(),/signal right before the fork/)
  assert.equal(await page.locator('#kallio-drive-credit').isVisible(),true)
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(await page.locator('#control-title').innerText(),'Driving controls')
  assert.equal(await page.locator('#steer-keys dt').innerText(),'Steer')
  assert.match(await page.locator('#control-note').innerText(),/Hold the brake/)
  const cues=[]
  for (const [a,b] of [[0,30],[30,160],[160,270],[270,batch.length]]) {
    cues.push(...await runStationFrames(page,batch.slice(a,b)))
    if (process.env.STATION_SCREENSHOTS) await page.screenshot({path:'output/station-'+a+'.png'})
  }
  assert.ok(cues.some(line=>line.includes('Red') && line.includes('Follow the right lane')))
  assert.ok(cues.some(line=>line.includes('Keep right and signal right')))
  assert.ok(cues.some(line=>line.includes('Drive between the blue finish markers')))
  assert.equal(await page.locator('#feedback-title').innerText(),'You reached Asema-aukio')
  assert.equal(await page.locator('#rule-events li').count(),3)
  assert.match(await page.locator('#rule-events').innerText(),/Stop line crossed on red · Asema-aukio/)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await click('open-history')
  await page.locator('#saved-events button').filter({hasText:'Stop line crossed on red · Asema-aukio'}).evaluate(el=>el.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  assert.equal(Number(await page.locator('#timeline').inputValue()),state.events[2].tick)
  assert.match(await page.locator('#timestamp').innerText(),/Stop line 3 · Red/)
  await page.locator('#observations').selectOption(String(state.events[0].tick))
  assert.match(await page.locator('#timestamp').innerText(),/Stop line 1 · Red/)
  return {ticks:state.tick,crossings:state.events.map(e=>e.tick)}
}
