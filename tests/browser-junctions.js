// Playwright CLI. Use the normal exercise picker, controls, report and replay event links.
async page => {
  page.setDefaultTimeout(20000)
  await page.reload()
  const choose = async name => {
    await page.getByLabel('Valitse harjoitus').selectOption({ label: name })
    await page.getByRole('button', { name: 'Aloita harjoitus' }).click()
  }
  const end = page.getByRole('button', { name: 'Katso uusinta' })
  const finish = async (coast=false) => {
    await page.keyboard.down('ArrowUp')
    if(coast) await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>=25)
    else await end.waitFor()
    await page.keyboard.up('ArrowUp')
    await end.waitFor()
  }
  await choose('Tasa-arvoinen risteys ilman liikennettä')
  await page.getByLabel('Nopeusrajoitus 30 km/h', {exact:true}).waitFor()
  for (const [key, name] of [['ArrowLeft','Vasemmalle'], ['ArrowRight','Oikealle']]) {
    await page.keyboard.down(key)
    await page.locator('#gaze').filter({ hasText: name }).waitFor()
    await page.keyboard.up(key)
  }
  await finish(true)
  await page.getByRole('heading', { name: 'Risteyksen ylitys onnistui' }).waitFor()
  await choose('Kärkikolmio vilkkaalla kadulla')
  await finish()
  await end.click()
  await page.getByRole('button', { name: /vasemmalta/ }).first().click()
  if (Number(await page.locator('#timeline').inputValue()) === 0) throw new Error('Missing cross-traffic event')
  await page.getByRole('button', { name: 'Palaa palautteeseen' }).click()
  await choose('STOP ja näkemäeste')
  // Coast toward the painted line and brake using the distance shown in the cockpit.
  await page.waitForFunction(() => document.getElementById('description').textContent.endsWith('viivaan 2 m.'))
  await page.keyboard.down('ArrowDown')
  await page.locator('#description').filter({ hasText: 'Pysähdys kirjattu' }).waitFor()
  for (const [key,label] of [['ArrowLeft','Vasemmalle'],['ArrowRight','Oikealle']]) {
    await page.keyboard.down(key)
    await page.locator('#gaze').filter({ hasText: label }).waitFor()
    await page.keyboard.up(key)
  }
  await page.locator('#description').filter({ hasText: 'Viimeinen auto ohitti ajolinjasi' }).waitFor()
  await page.keyboard.up('ArrowDown')
  await finish(true)
  await page.locator('#feedback-body').filter({ hasText: 'Pysähdyit viivan kohdalle' }).waitFor()
  await page.getByRole('button', { name: 'Yritä uudelleen' }).click()
  await finish()
  await end.click()
  await page.getByRole('link',{name:'Tieliikennelaki 729/2018, Liite 3.2, B6',exact:true}).waitFor()
  await page.getByRole('button', { name: /Pysäytysviiva ylittyi/ }).click()
  return { emptyCrossed: true, yieldConflictSought: true, stopped: true, missedStopTick: Number(await page.locator('#timeline').inputValue()) }
}
