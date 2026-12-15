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
      await page.keyboard.down('ArrowLeft')
      await page.locator('#description').filter({hasText:'Auto ajaa liittymäsi ohi'}).waitFor()
      await page.keyboard.up('ArrowLeft')
      await page.locator('#description').filter({hasText:'Auto ohitti liittymäsi'}).waitFor()
      await page.keyboard.up('ArrowDown')
    }
    await page.keyboard.down('ArrowUp')
    let steering, signalled = false, accelerating = true
    const deadline = Date.now() + 35000
    while (!(await review.isVisible()) && Date.now() < deadline) {
      const {cue,speed,target} = await page.evaluate(()=>{
        const el=id=>document.getElementById(id)
        const tip=el('bend-speed')
        return {cue:el('description').textContent,speed:Number(el('speed').textContent),
          target:tip.hidden ? Infinity : Number(tip.textContent.match(/(\d+) km\/h/)?.[1])}
      })
      if (wait && !(target>0)) throw Error('Missing practice speed')
      if (wait && accelerating !== (speed < target)) {
        accelerating = speed < target
        if (accelerating) await page.keyboard.down('ArrowUp')
        else await page.keyboard.up('ArrowUp')
      }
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
  if (!(await page.getByRole('heading', {name:'Turvallinen ajo kiertoliittymässä'}).isVisible()))
    throw Error('Unexpected roundabout result: '+await page.locator('#feedback-body').innerText())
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
