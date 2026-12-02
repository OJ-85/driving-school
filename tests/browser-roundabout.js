// Playwright CLI. Follow the visible steering cues with normal controls and review both runs.
async page => {
  await page.reload()
  page.setDefaultTimeout(20000)
  const button = name => page.getByRole('button', {name,exact:true})
  const review = button('Katso uusinta')
  await page.getByLabel('Valitse harjoitus').selectOption('koivula-roundabout')
  await button('Aloita harjoitus').click()
  await page.getByRole('button', { name: 'Pidä tauko', exact: true }).waitFor()
  await page.getByLabel('Nopeusrajoitus 30 km/h', {exact:true}).waitFor()
  async function drive(wait, signal) {
    if (wait) {
      await page.keyboard.down('ArrowDown')
      await page.waitForTimeout(3800)
      await page.keyboard.up('ArrowDown')
    }
    await page.keyboard.down('ArrowUp')
    let steering, signalled = false
    const deadline = Date.now() + 20000
    while (!(await review.isVisible()) && Date.now() < deadline) {
      const cue = await page.locator('#description').innerText()
      if (signal && !signalled && cue.includes('Ensimmäinen liittymä ohitettu')) {
        await page.keyboard.press('x')
        signalled = true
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
  await drive(true,true)
  await page.getByRole('heading', {name:'Turvallinen ajo kiertoliittymässä'}).waitFor()
  await button('Yritä uudelleen').click()
  await drive(false,false)
  await review.click()
  const forcedBrake = page.getByRole('button', {name:/Ympyrässä ajava joutui jarruttamaan/})
  await forcedBrake.click()
  const tick = Number(await page.locator('#timeline').inputValue())
  if (tick <= 0) throw new Error('Missing merge conflict tick')
  await button('Vaihda ohjaamoon').click()
  await page.getByRole('group', {name:'Ohjaamon peilit'}).waitFor()
  return { secondExit: true, conflict: await forcedBrake.innerText(), tick }
}
