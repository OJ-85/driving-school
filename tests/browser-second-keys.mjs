import assert from 'node:assert/strict'

// B-25: every action can take a second key; W/S start as the pedals' second keys and choices survive a reload.
export default async function secondKeys(page, base) {
  page.setDefaultTimeout(20000)
  const open = async () => {
    await page.goto(base)
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling: 25})
    await page.locator('#open-settings').evaluate(el => el.click())
    await page.locator('#keyboard-panel summary').click()
  }
  await page.goto(base)
  await page.evaluate(() => localStorage.removeItem('ajovuoro.key-bindings'))
  await open()
  assert.equal(await page.locator('#binding-gas-2').inputValue(), 'KeyW')
  assert.equal(await page.locator('#binding-horn-2').inputValue(), '')
  await page.locator('#binding-horn-2').selectOption('Space')
  // A key that is another action's main key is refused.
  await page.locator('#binding-lookLeft-2').selectOption('KeyA')
  assert.equal(await page.locator('#binding-lookLeft-2').inputValue(), '')
  assert.match(await page.locator('#key-status').textContent(), /päänäppäin/)
  await open()
  assert.equal(await page.locator('#binding-horn-2').inputValue(), 'Space')
  assert.equal(await page.locator('#binding-horn-2').getAttribute('aria-label'), 'Äänimerkki: toinen näppäin')
  await page.locator('#key-list').screenshot({ path: '/tmp/second-keys.png' })
  await page.locator('#reset-keys').click()
  assert.equal(await page.locator('#binding-horn-2').inputValue(), '')
  return { ok: true }
}
