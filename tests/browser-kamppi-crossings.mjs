import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'
import { installKallioController, runControllerFrames } from './browser-kallio-planned.mjs'

export async function beginStationDrive(page,base,frames,{id,start,title,other}) {
  const input=frames.map(({steer,gas,brake,signal,check})=>({
    axis:steer===0 ? 0 : Math.sign(steer)*0.12+steer*0.88,gas:Number(gas),brake:Number(brake),signal,check,
  }))
  const click=id=>page.locator('#'+id).evaluate(el=>el.click())
  const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  await installKallioController(page)
  await page.setViewportSize({width:1100,height:720})
  await page.goto(base)
  await ready()
  await click('open-settings')
  await page.locator('#settings-language').selectOption('en')
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  await click('open-kamppi-map')
  await page.locator('#kamppi-planner summary').evaluate(el=>el.click())
  await page.waitForFunction(()=>!document.getElementById('kamppi-directions').hidden,null,{polling:25})
  await click('kamppi-station-route')
  assert.equal(await page.locator('#drive-kamppi-'+id).innerText(),start)
  await click('drive-kamppi-'+id)
  assert.equal(await page.locator('#title').innerText(),title)
  assert.equal(await page.locator('#other-label').innerText(),other)
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  return {input,click,ready}
}

export default async function crosswalkDrive(page,base) {
  const {crossingDrive}=await tsImport('./kamppi-controller.ts',import.meta.url)
  const clean=process.env.CLEAN_CROSSINGS==='1'
  const {state,frames}=await crossingDrive(!clean)
  const {input,click,ready}=await beginStationDrive(page,base,frames,{
    id:'walk',start:'Practise pedestrian crossings',title:'Two crossings on the way to Asema-aukio',other:'Two pedestrians',
  })
  const cues=[]
  const stops=clean ? [200,260,286,375,430,480,input.length] : [200,260,286,input.length]
  let a=0
  for (const b of stops) {
    cues.push(...await runControllerFrames(page,input.slice(a,b)))
    if (process.env.STATION_SCREENSHOTS) await page.screenshot({path:'output/crossing-'+b+'.png'})
    a=b
  }
  assert.ok(cues.some(line=>line.includes('Green light, pedestrian still crossing')))
  if (clean) {
    assert.equal(await page.locator('#feedback-title').innerText(),'You reached Asema-aukio')
    assert.equal(await page.locator('#rule-events li').count(),0)
  } else {
    assert.equal(await page.locator('#feedback-title').innerText(),'Contact with a pedestrian')
    assert.match(await page.locator('#rule-events').innerText(),/The pedestrian was blocked/)
  }
  await page.locator('#history-save-status').waitFor({state:'hidden'})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await click('open-history')
  await page.locator('#history-replay').waitFor()
  if (clean) await click('history-replay')
  else await page.locator('#saved-events button').filter({hasText:'Collision with the pedestrian'}).evaluate(el=>el.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  const tick=async()=>Number(await page.locator('#timeline').inputValue())
  if (!clean) assert.equal(await tick(),state.tick)
  const jump=async label=>{
    const option=page.locator('#observations option').filter({hasText:label}).first()
    await page.locator('#observations').selectOption(await option.getAttribute('value'))
    assert.ok((await page.locator('#timestamp').innerText()).includes(label),label)
    return tick()
  }
  const green=await jump('Green light, pedestrian still crossing')
  await page.evaluate(()=>window.kallioFrame())
  assert.equal(await page.locator('#station-line').getAttribute('stroke'),'#56ffc5')
  assert.match(await page.locator('#station-walker').getAttribute('d'),/^M/)
  assert.match(await page.locator('#junction-phase').innerText(),/Green light, pedestrian still crossing/)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/kamppi-walk.png'})
  const start=await jump('Pedestrian sets off from the left')
  if (clean) {
    const clear=await jump('Pedestrian clear of the road')
    const right=await jump('Pedestrian sets off from the right')
    assert.ok(start<green && green<clear && clear<right && right<state.tick)
    assert.equal(await page.locator('#observations option').filter({hasText:'Pedestrian clear of the road'}).count(),2)
    return {start,green,clear,right,finish:state.tick}
  }
  const blocked=await jump('Pedestrian forced to stop')
  assert.ok(start<green && green<blocked && blocked<state.tick)
  return {start,green,blocked,contact:state.tick}
}
