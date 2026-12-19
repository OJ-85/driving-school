import assert from 'node:assert/strict'
import { installKallioController } from './browser-kallio-planned.mjs'

export default async function queueDrive(page,base) {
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
  assert.equal(await page.locator('#drive-kamppi-queue').innerText(),'Drive in traffic to Asema-aukio','map button')
  await click('drive-kamppi-queue')
  assert.equal(await page.locator('#title').innerText(),'In traffic to Asema-aukio','exercise title')
  assert.match(await page.locator('#description').innerText(),/two-second gap/)
  assert.equal(await page.locator('#other-label').innerText(),'Two cars ahead','traffic summary')
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  // Deliberately keep rolling towards the stationary queue at around 19 km/h.
  const cues=[]
  for (let i=0;i<10;i++) {
    cues.push(...await page.evaluate(()=>{
      const lines=[]
      for (let j=0;j<10 && document.getElementById('review').hidden;j++) {
        const gas=Number(document.getElementById('speed').textContent)<19 ? 1 : 0
        lines.push(window.kallioFrame({gas,brake:0,axis:0}))
      }
      return lines
    }))
    if (process.env.STATION_SCREENSHOTS && [0,3,5].includes(i)) await page.screenshot({path:'output/queue-'+i+'.png'})
    if (!await page.locator('#review').isHidden()) break
  }
  assert.ok(cues.some(line=>line.includes('Car ahead braking')))
  assert.ok(cues.some(line=>line.includes('Leave more space')))
  assert.equal(await page.locator('#feedback-title').innerText(),'Collision with another car')
  assert.match(await page.locator('#rule-events').innerText(),/Following distance too short/)
  async function checkSources(id) {
    const list=page.locator('#'+id)
    const gap=list.locator('li').filter({hasText:'Following distance too short'})
    const hit=list.locator('li').filter({hasText:'Collision with another car'})
    assert.match(await gap.locator('a').innerText(),/section 20 and the following-distance objective/)
    assert.match(await hit.locator('a').innerText(),/sections 3 and 20/)
    assert.equal(await list.locator('time[datetime="2026-12-19"]').count(),2)
    const reading=await gap.locator('p span').innerText()
    assert.match(reading,/Gap \d+\.\d m .*The exercise target is at least 2 s/)
    return reading
  }
  const reading=await checkSources('rule-events')
  await page.locator('#history-save-status').waitFor({state:'hidden'})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await click('open-history')
  assert.equal(await checkSources('saved-events'),reading)
  await page.locator('#saved-events button').filter({hasText:'Collision with another car'}).evaluate(el=>el.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  const impact=Number(await page.locator('#timeline').inputValue())
  assert.equal(await checkSources('rule-events'),reading)
  const braking=await page.locator('#observations option').filter({hasText:'Car ahead braking'}).first().getAttribute('value')
  assert.ok(Number(braking)>0 && Number(braking)<impact)
  await page.locator('#observations').selectOption(braking)
  assert.equal(await page.locator('#timeline').inputValue(),braking)
  assert.match(await page.locator('#timestamp').innerText(),/Car ahead braking/)
  assert.match(await page.locator('#timestamp').innerText(),/Gap \d+\.\d m/)
  await page.evaluate(()=>window.kallioFrame())
  assert.match(await page.locator('#station-gap').getAttribute('d'),/^M.+ L/)
  assert.ok(await page.locator('#station-gap').evaluate(node=>{
    const gap=node.getBoundingClientRect(),view=node.ownerSVGElement.getBoundingClientRect()
    return gap.left>view.left && gap.right<view.right && gap.top>view.top && gap.bottom<view.bottom
  }),'Both ends of the queue gap must stay on screen')
  assert.match(await page.locator('#shared-reading').innerText(),/Blue car · \d+ km\/h · Gap/)
  if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/kamppi-queue.png'})
  return {impact,braking}
}
