import assert from 'node:assert/strict'

export default async function deviceSettings(page,base) {
  const transfers=[]
  page.on('request',req=>transfers.push(req.url()))
  await page.goto(base)
  await page.locator('#open-settings').click()
  const link=page.locator('#open-device-test')
  assert.ok(!transfers.some(url=>url.includes('/assets/device-test-')))
  for(const [language,label,title,exam] of [
    ['fi','Mittaa laitteen suorituskyky','Laitteen suorituskyky','Koeajo Koivukadulla'],
    ['sv','Mät enhetens prestanda','Enhetens prestanda','Körprov på Koivukatu'],
    ['en','Test device performance','Device performance','Koivukatu exam drive'],
  ]) {
    await page.locator('#settings-language').selectOption(language)
    assert.ok((await link.innerText()).includes(label))
    assert.equal(await link.getAttribute('target'),'_blank')
    const popup=page.waitForEvent('popup')
    await link.click()
    const test=await popup
    try {
      await test.locator('#device-start').waitFor()
      assert.equal(await test.locator('html').getAttribute('lang'),language)
      assert.equal(await test.locator('h1').innerText(),title)
      assert.equal(new URL(test.url()).search,'?benchmark=1&lang='+language)
      await test.setViewportSize({width:320,height:670})
      await test.getByRole('radio',{name:exam}).check()
      assert.ok(await test.locator('#device-exam').isChecked())
      await test.locator('#device-start').click()
      assert.ok(await test.locator('#device-result').innerText())
      assert.ok(await test.locator('#device-save').isHidden())
      assert.ok(await test.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    } finally {await test.close()}
    assert.ok(await page.locator('#settings').isVisible())
  }
  return {languages:3,isolated:true}
}
