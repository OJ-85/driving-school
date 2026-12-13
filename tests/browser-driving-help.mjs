import assert from 'node:assert/strict'

export default async function drivingHelp(page, base) {
  await page.setViewportSize({width:960, height:640})
  await page.goto(base)
  await page.locator('#open-settings').click()
  await page.locator('#keyboard-panel summary').click()
  await page.locator('#binding-horn').selectOption('Space')
  const panel = page.locator('#controls')
  const layouts = {
    sv: ['Körreglage', 'Gas', 'Håll Mellanslag eller knappen Signalhorn på instrumentpanelen intryckt.', 'eller klicka på en spegel.'],
    en: ['Driving controls', 'Accelerator', 'Hold Space or the Horn button on the dashboard.', 'or click a mirror.'],
    fi: ['Ajohallinta', 'Kaasu', 'Pidä Välilyönti tai mittariston Torvi-painike painettuna.', 'tai paina peiliä hiirellä.'],
  }
  for (const [language, [title, gas, horn, mirror]] of Object.entries(layouts)) {
    await page.locator('#settings-language').selectOption(language)
    assert.equal(await panel.getAttribute('lang'), language)
    assert.equal(await panel.locator('#control-title').textContent(), title)
    assert.equal(await panel.locator('dt').first().textContent(), gas)
    assert.equal(await panel.locator('dd:has(kbd[data-control=horn])').textContent(), horn)
    assert.equal(await panel.locator('[data-driving-help=clickMirror]').textContent(), mirror)
    assert.equal(await panel.locator('#control-note').getAttribute('lang'), language)
    assert.equal(await panel.locator('[data-driving-help]').evaluateAll(nodes => nodes.every(node => node.textContent.trim())), true)
    assert.equal(await panel.evaluate(el => el.scrollWidth <= el.clientWidth), true, language + ' help overflows')
  }
  await page.locator('#binding-horn').selectOption('KeyT')
  assert.equal(await panel.locator('kbd[data-control=horn]').textContent(), 'T')
}
