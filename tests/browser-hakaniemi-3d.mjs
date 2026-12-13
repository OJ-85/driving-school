import assert from 'node:assert/strict'
import { budget } from './browser-kamppi-perf.mjs'
import { drawn, measure } from './browser-lansisatama-3d.mjs'

// Kallio–Hakaniemi in 3D (backlog B-82): trams, one-way streets, the Hakaniemi shore, within the Kamppi budget on low.
export default async function hakaniemi3d(page,base) {
  page.setDefaultTimeout(20000)
  const standard=await measure(page,base,'standard','hakaniemi',/Hakaniemi/)
  assert.ok(standard.tiles>=4 && standard.calls>=8,'3D view drew too little: '+JSON.stringify(standard))
  const low=await measure(page,base,'low','hakaniemi',/Hakaniemi/)
  assert.ok(low.calls<=budget.calls,'Too many draw calls on low: '+JSON.stringify(low))
  assert.ok(low.triangles<=budget.triangles,'Too many triangles on low: '+JSON.stringify(low))
  assert.ok(low.triangles<standard.triangles,'Low graphics should drop the trees')
  const streets=await page.locator('#hakaniemi-street option').allTextContents()
  for (const name of ['Hämeentie','Helsinginkatu','Siltasaarenkatu','Sturenkatu']) assert.ok(streets.includes(name),'Missing street '+name)
  await page.locator('#hakaniemi-street').selectOption('Siltasaarenkatu')
  await page.waitForTimeout(800)
  assert.ok((await drawn(page.locator('#hakaniemi-3d'))).calls>=4,'3D view empty at Siltasaarenkatu')
  await page.keyboard.press('Escape')
  return {low,standard}
}
