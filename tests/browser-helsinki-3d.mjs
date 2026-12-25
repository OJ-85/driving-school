import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { budget } from './browser-kamppi-perf.mjs'

// One Helsinki area in 3D (backlog B-82, B-100), chosen with ?area=<id>. Every area must draw its
// tiles and stay within the Kamppi draw-call and triangle budget on low graphics.
// The settings file data/osm/areas/<id>.json lists the streets to visit.
const drawn = canvas => canvas.evaluate(el => ({tiles:Number(el.dataset.tiles),calls:Number(el.dataset.calls),triangles:Number(el.dataset.triangles)}))

// Tiles build a few per frame; take the cost once it has stopped growing.
async function settled(canvas) {
  let last = {tiles:0,calls:0,triangles:0}
  for (let i = 0, same = 0; i < 80 && same < 5; i++) {
    await canvas.page().waitForTimeout(150)
    const now = await drawn(canvas)
    same = now.calls === last.calls && now.triangles === last.triangles && now.calls > 0 ? same+1 : 0
    last = now
  }
  return last
}

export default async function helsinki3d(page, base, query) {
  const id = query?.get('area') ?? 'keskusta'
  const area = JSON.parse(readFileSync(new URL('../data/osm/areas/'+id+'.json',import.meta.url),'utf8'))
  page.setDefaultTimeout(20000)
  const canvas = page.locator('#helsinki-3d'), dialog = page.locator('#helsinki-view')
  async function measure(quality) {
    await page.goto(base)
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'))
    await page.locator('#open-settings').evaluate(el => el.click())
    await page.locator('#graphics-quality').selectOption(quality)
    await page.locator('#settings form[method=dialog] button').evaluate(el => el.click())
    await page.locator('#open-helsinki-view').evaluate(el => el.click())
    await page.locator('#helsinki-area:not([disabled])').waitFor()
    if (await page.locator('#helsinki-area').inputValue() !== id) await page.locator('#helsinki-area').selectOption(id)
    await page.locator('#helsinki-street:not([disabled])').waitFor()
    await canvas.waitFor()
    return settled(canvas)
  }
  const standard = await measure('standard')
  assert.ok(standard.tiles >= 4 && standard.calls >= 8, '3D view drew too little: '+JSON.stringify(standard))
  const low = await measure('low')
  assert.ok(low.calls <= budget.calls, 'Too many draw calls on low: '+JSON.stringify(low))
  assert.ok(low.triangles <= budget.triangles, 'Too many triangles on low: '+JSON.stringify(low))
  assert.ok(low.triangles < standard.triangles, 'Low graphics should drop the trees: '+JSON.stringify({low,standard}))
  const streets = await page.locator('#helsinki-street option').evaluateAll(options => options.map(option => option.value))
  const visits = {}
  for (const name of area.streets) {
    assert.ok(streets.includes(name), 'Missing street '+name)
    await page.locator('#helsinki-street').selectOption(name)
    const cost = visits[name] = await settled(canvas)
    assert.ok(cost.calls >= 4, '3D view empty at '+name)
    assert.ok(cost.calls <= budget.calls && cost.triangles <= budget.triangles, 'Over the low budget at '+name+': '+JSON.stringify(cost))
  }
  await page.keyboard.press('Escape')
  assert.equal(await dialog.evaluate(el => el.open), false)
  return {low, standard, visits}
}
