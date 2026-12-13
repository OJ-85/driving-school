import assert from 'node:assert/strict'

// The Kamppi street map offers a 3D view built from OSM tiles (backlog B-68, B-83).
export default async function kamppi3d(page,base) {
  page.setDefaultTimeout(20000)
  await page.goto(base)
  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'))
  if (!await page.locator('#tools-menu').evaluate(el=>el.open)) await page.locator('#tools-summary').click()
  await page.locator('#open-kamppi-map').click()
  await page.locator('#kamppi-info').filter({hasText:'Mannerheimintie'}).waitFor()
  const toggle=page.locator('#kamppi-view'),canvas=page.locator('#kamppi-3d')
  assert.equal(await toggle.textContent(),'Näytä 3D-näkymä')
  await toggle.click()
  await canvas.waitFor()
  assert.equal(await page.locator('#kamppi-drawing').isVisible(),false)
  assert.equal(await toggle.textContent(),'Näytä kartta')
  // The canvas shows at once; focus moves to it after the 3D module and landscape have loaded.
  await page.waitForFunction(()=>document.activeElement?.id==='kamppi-3d')
  const drawn=()=>canvas.evaluate(el=>({tiles:Number(el.dataset.tiles),calls:Number(el.dataset.calls)}))
  await page.waitForFunction(()=>Number(document.getElementById('kamppi-3d').dataset.calls)>0)
  const first=await drawn()
  assert.ok(first.tiles>=4 && first.calls>=8,'3D view drew too little: '+JSON.stringify(first))
  await page.locator('#kamppi-street').selectOption('Bulevardi')
  await page.keyboard.press('+')
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(800)
  assert.ok((await drawn()).calls>=4,'3D view empty after moving')
  await toggle.click()
  assert.equal(await page.locator('#kamppi-drawing').isVisible(),true)
  await page.keyboard.press('Escape')
  return first
}
