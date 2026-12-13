import assert from 'node:assert/strict'
import { budget } from './browser-kamppi-perf.mjs'

// Länsisatama–Jätkäsaari, Ruoholahti and Länsiväylä in 3D (backlog B-82): the sea built from the OSM
// coastline, quays, bridges and the district tiles, within the Kamppi draw-call and triangle budget.
export default async function lansisatama3d(page,base) {
  page.setDefaultTimeout(20000)
  await page.goto(base)
  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'))
  if (!await page.locator('#tools-menu').evaluate(el=>el.open)) await page.locator('#tools-summary').click()
  const open=page.locator('#open-lansisatama-view')
  assert.match(await open.textContent(),/Jätkäsaari/)
  await open.click()
  const canvas=page.locator('#lansisatama-3d')
  await page.waitForFunction(()=>document.activeElement?.id==='lansisatama-3d')
  const drawn=()=>canvas.evaluate(el=>({tiles:Number(el.dataset.tiles),calls:Number(el.dataset.calls),triangles:Number(el.dataset.triangles)}))
  // Tiles build a few per frame; take the cost once it has stopped growing.
  let last={tiles:0,calls:0,triangles:0}
  for (let i=0,same=0;i<80 && same<5;i++) {
    await page.waitForTimeout(150)
    const now=await drawn()
    same=now.calls===last.calls && now.triangles===last.triangles && now.calls>0 ? same+1 : 0
    last=now
  }
  assert.ok(last.tiles>=4 && last.calls>=8,'3D view drew too little: '+JSON.stringify(last))
  assert.ok(last.calls<=budget.calls,'Too many draw calls: '+JSON.stringify(last))
  assert.ok(last.triangles<=budget.triangles,'Too many triangles: '+JSON.stringify(last))
  const streets=await page.locator('#lansisatama-street option').allTextContents()
  for (const name of ['Länsiväylä','Lauttasaaren silta','Tyynenmerenkatu','Porkkalankatu']) assert.ok(streets.includes(name),'Missing street '+name)
  await page.locator('#lansisatama-street').selectOption('Lauttasaaren silta')
  await canvas.focus()
  await page.keyboard.press('-')
  await page.waitForTimeout(800)
  assert.ok((await drawn()).calls>=4,'3D view empty at the Lauttasaari bridge')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#lansisatama-view').evaluate(el=>el.open),false)
  return last
}
