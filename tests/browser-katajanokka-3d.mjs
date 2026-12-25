import assert from 'node:assert/strict'
import { budget } from './browser-kamppi-perf.mjs'
import { drawn, measure } from './browser-lansisatama-3d.mjs'

// Katajanokka and its ferry terminal in 3D (backlog B-98): island shore and quays, within the Kamppi budget on low.
export default async function katajanokka3d(page,base) {
  page.setDefaultTimeout(20000)
  const standard=await measure(page,base,'standard','katajanokka',/Katajanokka/)
  assert.ok(standard.tiles>=4 && standard.calls>=8,'3D view drew too little: '+JSON.stringify(standard))
  const low=await measure(page,base,'low','katajanokka',/Katajanokka/)
  assert.ok(low.calls<=budget.calls,'Too many draw calls on low: '+JSON.stringify(low))
  assert.ok(low.triangles<=budget.triangles,'Too many triangles on low: '+JSON.stringify(low))
  assert.ok(low.triangles<standard.triangles,'Low graphics should drop the trees')
  const streets=await page.locator('#katajanokka-street option').allTextContents()
  for (const name of ['Katajanokanlaituri','Pohjoisranta','Kanavakatu','Satamakatu']) assert.ok(streets.includes(name),'Missing street '+name)
  await page.locator('#katajanokka-street').selectOption('Pohjoisranta')
  await page.waitForTimeout(800)
  assert.ok((await drawn(page.locator('#katajanokka-3d'))).calls>=4,'3D view empty at Pohjoisranta')
  await page.keyboard.press('Escape')
  return {low,standard}
}
