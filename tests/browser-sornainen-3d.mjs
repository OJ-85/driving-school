import assert from 'node:assert/strict'
import { budget } from './browser-kamppi-perf.mjs'
import { drawn, measure } from './browser-lansisatama-3d.mjs'

// Sörnäinen, Kalasatama and Itäväylä in 3D (backlog B-99): arterials, the Itäväylä start and the shore, within the Kamppi budget on low.
export default async function sornainen3d(page,base) {
  page.setDefaultTimeout(20000)
  const standard=await measure(page,base,'standard','sornainen',/Kalasatama/)
  assert.ok(standard.tiles>=4 && standard.calls>=8,'3D view drew too little: '+JSON.stringify(standard))
  const low=await measure(page,base,'low','sornainen',/Kalasatama/)
  assert.ok(low.calls<=budget.calls,'Too many draw calls on low: '+JSON.stringify(low))
  assert.ok(low.triangles<=budget.triangles,'Too many triangles on low: '+JSON.stringify(low))
  assert.ok(low.triangles<standard.triangles,'Low graphics should drop the trees: '+JSON.stringify({low,standard}))
  const streets=await page.locator('#sornainen-street option').allTextContents()
  for (const name of ['Itäväylä','Sörnäisten rantatie','Hermannin rantatie','Kalasatamankatu']) assert.ok(streets.includes(name),'Missing street '+name)
  await page.locator('#sornainen-street').selectOption('Kulosaarensilta')
  await page.waitForTimeout(800)
  assert.ok((await drawn(page.locator('#sornainen-3d'))).calls>=4,'3D view empty at Kulosaarensilta')
  await page.keyboard.press('Escape')
  return {low,standard}
}
