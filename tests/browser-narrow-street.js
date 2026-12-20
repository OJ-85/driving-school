// Playwright CLI. Drive, yield, signal, and inspect the obstruction with the learner's controls.
async page => {
  await page.reload()
  page.setDefaultTimeout(20000)
  const button = name => page.getByRole('button', { name, exact: true })
  const review = button('Katso uusinta')
  const description = page.locator('#description')
  await page.locator('#startup').waitFor({state:'hidden'})
  await page.locator('#solo-mode').click()
  await page.getByLabel('Valitse harjoitus').selectOption('koivula-narrow-street')
  await button('Aloita harjoitus').click()
  await page.getByRole('button', { name: 'Pidä tauko', exact: true }).waitFor()
  await page.getByLabel('Nopeusrajoitus 30 km/h', { exact:true }).waitFor()
  async function check(key, label) {
    await page.keyboard.down(key)
    await page.waitForFunction(text => document.querySelector('#gaze').textContent === text, label)
    await page.keyboard.up(key)
  }
  async function passRow(rush) {
    if (!rush) {
      await page.keyboard.down('ArrowDown')
      await check('1', 'Vasen sivupeili')
      await check('q', 'Vasemman olan yli')
      await description.filter({hasText:'Vastaantuleva ohitti sinut.'}).waitFor()
      await page.keyboard.up('ArrowDown')
    }
    await page.keyboard.press('z')
    await page.keyboard.down('ArrowUp')
    if (rush) {
      // Ignore the advice to wait and pull into the approaching car's path.
      await page.waitForTimeout(1400)
      await page.keyboard.down('a')
      await page.waitForFunction(() => document.getElementById('description').textContent.includes('Pidä sivuvaraa'))
      await page.keyboard.up('a')
    }
    let steering, checked = false, indicated = false, accelerating = true
    const deadline = Date.now() + 18000
    while (!(await review.isVisible()) && Date.now() < deadline) {
      const {cue,speed} = await page.evaluate(()=>({
        cue:document.getElementById('description').textContent,speed:Number(document.getElementById('speed').textContent),
      }))
      if (!rush && accelerating !== (speed<26)) {
        accelerating=speed<26
        if (accelerating) await page.keyboard.down('ArrowUp')
        else await page.keyboard.up('ArrowUp')
      }
      if (!rush && !checked && cue.includes('Tarkista oikea peili')) {
        await check('3', 'Oikea sivupeili')
        await check('e', 'Oikean olan yli')
        checked = true
      }
      if (!indicated && cue.includes('Autorivi ohitettu.')) {
        await page.keyboard.press('x')
        indicated = true
      }
      const key = cue.startsWith('Ohjaa oikealle') ? 'd' : cue.startsWith('Ohjaa vasemmalle') ? 'a' : undefined
      if (key !== steering) {
        if (steering) await page.keyboard.up(steering)
        if (key) await page.keyboard.down(key)
        steering = key
      }
      await page.waitForTimeout(12)
    }
    if (steering) await page.keyboard.up(steering)
    await page.keyboard.up('ArrowUp')
    await review.waitFor()
  }
  await passRow(false)
  await page.getByRole('heading', {name:'Turvallinen kohtaaminen'}).waitFor()
  await button('Yritä uudelleen').click()
  await page.keyboard.down('ArrowUp')
  await review.waitFor()
  await page.keyboard.up('ArrowUp')
  await review.click()
  await page.locator('#rule-events').getByRole('button', {name:/Osuma pysäköityyn autoon.*1\. pysäköity/}).click()
  const parkedTick = Number(await page.locator('#timeline').inputValue())
  await button('Palaa palautteeseen').click()
  await button('Yritä uudelleen').click()
  await passRow(true)
  await review.click()
  await page.locator('#rule-events').getByRole('button', {name:/Vastaantuleva joutui jarruttamaan/}).click()
  const yieldTick = Number(await page.locator('#timeline').inputValue())
  if (!parkedTick || !yieldTick) throw new Error('Missing replay event')
  await button('Vaihda ohjaamoon').click()
  await page.getByRole('group', {name:'Ohjaamon peilit'}).waitFor()
  return {clean: true, parkedTick, yieldTick}
}
