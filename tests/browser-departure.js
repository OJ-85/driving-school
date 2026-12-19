// Playwright CLI. Steer using the same coaching text displayed to the learner.
async page => {
  page.setDefaultTimeout(15000)
  await page.setViewportSize({width:800,height:620})
  // Keep the keyboard and steering decisions in sync even with slow software rendering.
  await page.addInitScript(()=>{
    let time=0,pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.advanceDeparture=(ticks=1)=>{
      time+=ticks*(1000/60+0.000001)
      const callbacks=pending
      pending=[]
      callbacks.forEach(fn=>fn(time))
    }
  })
  await page.reload()
  await page.locator('#startup').waitFor({state:'hidden'})
  await page.locator('#open-settings').click()
  await page.locator('#graphics-quality').selectOption('low')
  await page.locator('#settings form[method=dialog] button').click()
  await page.locator('#solo-mode').click()
  await page.getByLabel('Valitse harjoitus').selectOption({ label: 'Liikkeellelähtö tien reunasta' })
  await page.getByRole('button', { name: 'Aloita harjoitus' }).click()
  await page.getByRole('button', { name: 'Pidä tauko', exact: true }).waitFor()
  await page.evaluate(()=>window.advanceDeparture())
  await page.getByLabel('Nopeusrajoitus 30 km/h', { exact:true }).waitFor()
  for (const [key, name] of [['1','Vasen sivupeili'], ['q','Vasemman olan yli']]) {
    await page.keyboard.down(key)
    await page.evaluate(()=>window.advanceDeparture())
    await page.locator('#gaze').filter({ hasText: name }).waitFor()
    await page.keyboard.up(key)
  }
  await page.keyboard.press('z')
  await page.evaluate(()=>window.advanceDeparture())
  await page.locator('#indicator').filter({ hasText: 'Vasen' }).waitFor()
  await page.evaluate(()=>{
    for(let i=0;i<60;i++){
      if(document.getElementById('description').textContent.includes('Tarkista vielä, että kaistalla on tilaa')) return
      window.advanceDeparture(8)
    }
    throw Error('The passing car never cleared the bay')
  })
  await page.keyboard.down('ArrowUp')
  let steering
  const end = page.getByRole('button', { name: 'Katso uusinta' })
  for(let tick=0;tick<600;tick++) {
    const cue=await page.evaluate(()=>{
      window.advanceDeparture()
      return document.getElementById('review').hidden ? document.getElementById('description').textContent : null
    })
    if(cue===null) break
    const next = cue.startsWith('Ohjaa vasemmalle') ? 'a' : cue.startsWith('Ohjaa oikealle') ? 'd' : undefined
    if (steering !== next) {
      if (steering) await page.keyboard.up(steering)
      if (next) await page.keyboard.down(next)
      steering = next
    }
  }
  await page.keyboard.up('ArrowUp')
  if (steering) await page.keyboard.up(steering)
  if(!(await end.isVisible())) throw Error('Departure did not finish in ten simulated seconds')
  if(await page.locator('#rule-events li').count()) throw Error(await page.locator('#rule-events').textContent())
  await page.getByRole('heading', { name: 'Turvallinen liikkeellelähtö' }).waitFor()
  await end.click()
  await page.getByLabel('Katsehavainnot').selectOption({ index: 2 })
  await page.evaluate(()=>window.advanceDeparture())
  await page.locator('#gaze').filter({ hasText: 'Vasemman olan yli' }).waitFor()
  await page.getByRole('button', { name: 'Palaa palautteeseen' }).click()
  await page.getByRole('button', { name: 'Yritä uudelleen' }).click()
  await page.keyboard.down('ArrowUp')
  await page.evaluate(()=>{
    for(let i=0;i<75 && document.getElementById('review').hidden;i++) window.advanceDeparture(8)
  })
  await end.waitFor()
  await page.keyboard.up('ArrowUp')
  await end.click()
  const event = page.getByRole('button', { name: /Vasen suuntamerkki puuttui/ })
  await event.click()
  const row=page.locator('#rule-events li').filter({hasText:'Vasen suuntamerkki puuttui'})
  if(!(await row.locator('a').textContent()).includes('48 § 1 mom. 1 kohta ja 2 mom.') ||
    await row.locator('time[datetime="2026-12-19"]').count()!==1 ||
    (await row.textContent()).includes('0,5 s')) throw Error('Wrong kerb departure signal reference')
  const tick = Number(await page.locator('#timeline').inputValue())
  if (tick <= 0) throw new Error('Missing departure event timestamp')
  return { clean: true, mistakes: await page.locator('#rule-events li').count(), eventTick: tick }
}
