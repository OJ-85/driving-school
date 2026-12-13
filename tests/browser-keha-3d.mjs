import assert from 'node:assert/strict'
import { budget } from './browser-kamppi-perf.mjs'
import { drawn, measure } from './browser-lansisatama-3d.mjs'

// Kehä I from Tuusulanväylä to Lahdenväylä in 3D (backlog B-82): four merged API tiles, within the Kamppi budget on low.
export default async function keha3d(page,base) {
  page.setDefaultTimeout(20000)
  const standard=await measure(page,base,'standard','keha',/Kehä I/)
  assert.ok(standard.tiles>=4 && standard.calls>=8,'3D view drew too little: '+JSON.stringify(standard))
  const low=await measure(page,base,'low','keha',/Kehä I/)
  assert.ok(low.calls<=budget.calls,'Too many draw calls on low: '+JSON.stringify(low))
  assert.ok(low.triangles<=budget.triangles,'Too many triangles on low: '+JSON.stringify(low))
  assert.ok(low.triangles<standard.triangles,'Low graphics should drop the trees')
  const streets=await page.locator('#keha-street option').allTextContents()
  for (const name of ['Kehä I','Tuusulanväylä','Lahdenväylä','Malminkaari']) assert.ok(streets.includes(name),'Missing street '+name)
  for (const name of ['Lahdenväylä','Tuusulanväylä']) {
    await page.locator('#keha-street').selectOption(name)
    await page.waitForTimeout(800)
    assert.ok((await drawn(page.locator('#keha-3d'))).calls>=4,'3D view empty at '+name)
  }
  await page.keyboard.press('Escape')
  return {low,standard}
}
