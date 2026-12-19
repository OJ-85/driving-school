import assert from 'node:assert/strict'

// Helsinki quality gate (B-81): the imported Kamppi district must stay within the draw-call and
// triangle budget on "low" graphics, measured on the main driving view of the station drive.
// Measured 79 calls and 90k triangles in December 2026, with shopfronts, cornices, footpaths and pitched roofs.
// The budget leaves room for detail but catches a tile or layer that stops merging.
export const budget = {calls: 90, triangles: 120000}

async function measure(page, base, quality, open) {
  const click = id => page.locator('#'+id).evaluate(el => el.click())
  if (open) {
    await page.goto(base)
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling: 25})
  }
  await click('open-settings')
  await page.locator('#graphics-quality').selectOption(quality)
  await page.locator('#settings form[method=dialog] button').evaluate(el => el.click())
  if (open) {
    await open(click)
    await page.locator('#primary:not([disabled])').evaluate(el => el.click())
  }
  return readCost(page, quality === 'low')
}

async function readCost(page, low) {
  // Wait for the loaded district and a frame at the selected resolution.
  // A paused drive can still be showing the last frame from before the change.
  const cost = await page.waitForFunction(low => {
    const canvas = document.querySelector('main canvas')
    if (!(Number(canvas.dataset.districtTiles) > 0) ||
        Math.abs(canvas.width/canvas.clientWidth-(low ? .75 : 1)) >= .01) return
    return {calls:Number(canvas.dataset.calls), triangles:Number(canvas.dataset.triangles)}
  }, low, {polling:100})
  return cost.jsonValue()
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
  const low = await measure(page, base, 'low', station)
  const raised = await measure(page, base, 'standard')
  const result = {low, standard: await measure(page, base, 'standard', station)}
  assert.ok(result.low.calls > 40, 'Kamppi district did not load: ' + JSON.stringify(result.low))
  assert.ok(result.low.calls <= budget.calls, 'Too many draw calls on low: ' + JSON.stringify(result.low))
  assert.ok(result.low.triangles <= budget.triangles, 'Too many triangles on low: ' + JSON.stringify(result.low))
  assert.ok(result.low.triangles < result.standard.triangles, 'Low graphics should drop the trees')
  // Keep the loaded district and vehicle pose. Reducing the drawing buffer
  // alone must not count as dropping the high-detail geometry.
  const reduced = await measure(page, base, 'low')
  const restored = await measure(page, base, 'standard')
  const measurements = JSON.stringify({...result,raised,reduced,restored})
  assert.deepEqual(raised, result.standard, 'Adding scenery after starting with low graphics '+measurements)
  assert.deepEqual(reduced, result.low, 'Reducing graphics in a loaded district '+measurements)
  assert.deepEqual(restored, result.standard, 'Restoring graphics in a loaded district '+measurements)
  // Exercise the automatic fallback separately from real-time GPU measurements.
  // A parked car in drive keeps exactly the camera pose used for both baselines.
  assert.deepEqual(await measure(page, base, 'auto'), result.standard)
  await page.evaluate(() => {
    const request = window.requestAnimationFrame.bind(window)
    let time = performance.now()
    window.requestAnimationFrame = callback => request(() => callback(time += 500))
    document.getElementById('primary').click()
  })
  const automatic = await readCost(page, true)
  assert.equal(await page.locator('#graphics-quality').inputValue(), 'auto')
  assert.match(await page.locator('#graphics-status').textContent(), /^Kevyt /)
  assert.deepEqual(automatic, result.low, 'Automatic quality reduction during the drive')
  return result
}
