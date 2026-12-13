import assert from 'node:assert/strict'

// Helsinki quality gate (B-81): the imported Kamppi district must stay within the draw-call and
// triangle budget on "low" graphics, measured on the main driving view of the station drive.
// Measured 73 calls and 78k triangles in December 2026, with shopfronts, cornices, footpaths and pitched roofs (Koivula's first junction: 39 and 20k);
// the budget leaves room for detail but catches a tile or layer that stops merging.
export const budget = {calls: 90, triangles: 120000}

async function measure(page, base, quality, open) {
  const click = id => page.locator('#'+id).evaluate(el => el.click())
  await page.goto(base)
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling: 25})
  await click('open-settings')
  await page.locator('#graphics-quality').selectOption(quality)
  await page.locator('#settings form[method=dialog] button').evaluate(el => el.click())
  await open(click)
  await page.locator('#primary:not([disabled])').evaluate(el => el.click())
  const canvas = page.locator('main canvas').first()
  let last = {calls: 0, triangles: 0}
  // The district arrives asynchronously; take the cost once it has stopped growing.
  for (let i = 0, same = 0; i < 80 && same < 5; i++) {
    await page.evaluate(() => window.advance?.())
    await page.waitForTimeout(100)
    const now = await canvas.evaluate(el => ({calls: Number(el.dataset.calls), triangles: Number(el.dataset.triangles)}))
    same = now.calls === last.calls && now.triangles === last.triangles ? same + 1 : 0
    last = now
  }
  return last
}

export default async function kamppiPerf(page, base) {
  page.setDefaultTimeout(20000)
  const station = async click => {
    await click('open-kamppi-map')
    await page.locator('#kamppi-planner summary').evaluate(el => el.click())
    await page.waitForFunction(() => !document.getElementById('kamppi-directions').hidden, null, {polling: 25})
    await click('kamppi-station-route')
    await click('drive-kamppi-station')
  }
  const result = {low: await measure(page, base, 'low', station), standard: await measure(page, base, 'standard', station)}
  assert.ok(result.low.calls > 40, 'Kamppi district did not load: ' + JSON.stringify(result.low))
  assert.ok(result.low.calls <= budget.calls, 'Too many draw calls on low: ' + JSON.stringify(result.low))
  assert.ok(result.low.triangles <= budget.triangles, 'Too many triangles on low: ' + JSON.stringify(result.low))
  assert.ok(result.low.triangles < result.standard.triangles, 'Low graphics should drop the trees')
  return result
}
