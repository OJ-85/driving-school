// Exercise both crossings through the normal picker, keyboard, report and replay.
async page => {
  await page.reload()
  page.setDefaultTimeout(30000)
  const button = name => page.getByRole('button', { name, exact: true })
  const choose = async id => {
    await page.locator('#solo-mode').click()
    await page.getByLabel('Valitse harjoitus').selectOption(id)
    await button('Aloita harjoitus').click()
    await page.getByLabel('Nopeusrajoitus 30 km/h', { exact:true }).waitFor()
  }
  const finish = async () => {
    await page.keyboard.down('ArrowUp')
    await button('Katso uusinta').waitFor()
    await page.keyboard.up('ArrowUp')
  }
  const seek = async title => {
    await button('Katso uusinta').click()
    await page.getByRole('button', { name: new RegExp(title) }).click()
    const tick = Number(await page.locator('#timeline').inputValue())
    if (tick <= 0) throw new Error('Replay failed to seek to ' + title)
    await button('Vaihda ohjaamoon').click()
    await page.getByRole('group', { name: 'Ohjaamon peilit' }).waitFor()
    await button('Palaa palautteeseen').click()
    return tick
  }
  await choose('koivula-pedestrian')
  await finish()
  const contactTick = await seek('Osuma jalankulkijaan')
  await page.reload()
  await button('Edistyminen').click()
  await button('Katso tallennettu uusinta').click()
  await button('Palaa edistymiseen').waitFor()
  await page.locator('#rule-events').getByRole('button', { name: /Osuma jalankulkijaan/ }).click()
  if (Number(await page.locator('#timeline').inputValue()) !== contactTick) throw new Error('Archived pedestrian contact moved')
  await button('Palaa edistymiseen').click()
  await button('Sulje').click()
  await choose('koivula-stopped-at-crossing')
  await finish()
  const passTick = await seek('Pysähtynyt auto ohitettiin')
  await button('Yritä uudelleen').click()
  await page.waitForFunction(() => document.getElementById('description').textContent.endsWith('etureunaan 5 m.'))
  await page.keyboard.down('ArrowDown')
  await page.locator('#description').filter({ hasText: 'Pysähdys kirjattu' }).waitFor()
  await page.locator('#description').filter({ hasText: 'vastakkaisella jalkakäytävällä' }).waitFor()
  await page.keyboard.up('ArrowDown')
  await finish()
  await page.getByRole('heading', { name: 'Turvallinen suojatien ohitus' }).waitFor()
  await page.reload()
  await choose('koivula-running-child')
  await page.keyboard.down('ArrowDown')
  await page.locator('#description').filter({ hasText: 'Lapsi juoksee suojatien yli' }).waitFor()
  await page.locator('#description').filter({ hasText: 'vastakkaisella jalkakäytävällä' }).waitFor()
  await page.keyboard.up('ArrowDown')
  await finish()
  await page.getByRole('heading', { name: 'Turvallinen suojatien ohitus' }).waitFor()
  await button('Katso uusinta').click()
  const jump = async label => {
    const option = page.locator('#observations option').filter({ hasText: label })
    const tick = await option.getAttribute('value')
    await page.locator('#observations').selectOption(tick)
    if (await page.locator('#timeline').inputValue() !== tick) throw Error('Wrong replay time for ' + label)
    return Number(tick)
  }
  const brakeTick = await jump('Ensimmäinen jarrutus')
  const runTick = await jump('Lapsi lähti juoksemaan')
  if (!(brakeTick > 0 && brakeTick < runTick)) throw Error('Missing approach and running sequence')
  return { contactTick, passTick, childCrossing: { brakeTick, runTick, clean:true } }
}
