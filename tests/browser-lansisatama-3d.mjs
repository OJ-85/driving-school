import assert from 'node:assert/strict'
import { budget } from './browser-kamppi-perf.mjs'

// Länsisatama–Jätkäsaari, Ruoholahti and Länsiväylä in 3D (backlog B-82): the sea built from the OSM
// coastline, quays, bridges and the district tiles, within the Kamppi draw-call and triangle budget.
export async function measure(page,base,quality,id='lansisatama',title=/Jätkäsaari/) {
  await page.goto(base)
  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'))
  await page.locator('#open-settings').evaluate(el=>el.click())
  await page.locator('#graphics-quality').selectOption(quality)
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  if (!await page.locator('#tools-menu').evaluate(el=>el.open)) await page.locator('#tools-summary').click()
  const open=page.locator('#open-'+id+'-view')
  assert.match(await open.textContent(),title)
  await open.click()
  const canvas=page.locator('#'+id+'-3d')
  await page.waitForFunction(canvas=>document.activeElement?.id===canvas,id+'-3d')
  // Tiles build a few per frame; take the cost once it has stopped growing.
  let last={tiles:0,calls:0,triangles:0}
  for (let i=0,same=0;i<80 && same<5;i++) {
    await page.waitForTimeout(150)
    const now=await drawn(canvas)
    same=now.calls===last.calls && now.triangles===last.triangles && now.calls>0 ? same+1 : 0
    last=now
  }
  return last
}
export const drawn=canvas=>canvas.evaluate(el=>({tiles:Number(el.dataset.tiles),calls:Number(el.dataset.calls),triangles:Number(el.dataset.triangles)}))

export default async function lansisatama3d(page,base) {
  page.setDefaultTimeout(20000)
  const standard=await measure(page,base,'standard')
  assert.ok(standard.tiles>=4 && standard.calls>=8,'3D view drew too little: '+JSON.stringify(standard))
  // The Kamppi budget applies to low graphics, which leaves the trees out.
  const last=await measure(page,base,'low')
  assert.ok(last.calls<=budget.calls,'Too many draw calls on low: '+JSON.stringify(last))
  assert.ok(last.triangles<=budget.triangles,'Too many triangles on low: '+JSON.stringify(last))
  assert.ok(last.triangles<standard.triangles,'Low graphics should drop the trees')
  const canvas=page.locator('#lansisatama-3d')
  const streets=await page.locator('#lansisatama-street option').allTextContents()
  for (const name of ['Länsiväylä','Lauttasaaren silta','Tyynenmerenkatu','Porkkalankatu']) assert.ok(streets.includes(name),'Missing street '+name)
  await page.locator('#lansisatama-street').selectOption('Lauttasaaren silta')
  await canvas.focus()
  await page.keyboard.press('-')
  await page.waitForTimeout(800)
  assert.ok((await drawn(canvas)).calls>=4,'3D view empty at the Lauttasaari bridge')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#lansisatama-view').evaluate(el=>el.open),false)
  return {low:last,standard}
}
