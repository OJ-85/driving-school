// Run with playwright-cli run-code --filename tests/browser-flow.js against an open dev server.
async page => {
  // Keep the scans and speed corrections independent of the renderer's frame rate.
  await page.addInitScript(() => {
    let pending = [], time = 0
    window.requestAnimationFrame = fn => pending.push(fn)
    window.advance = (ticks = 1) => {
      while (ticks > 0) {
        const step = Math.min(ticks, 8)
        time += step * (1000 / 60 + 0.000001)
        ticks -= step
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    }
  })
  const advance = ticks => page.evaluate(count => window.advance(count), ticks)
  await page.reload()
  await page.waitForFunction(() => !document.documentElement.dataset.startup, null, {polling:25})
  await advance(1)
  await page.getByRole('button', { name: 'Aloita harjoitus' }).click()
  await page.getByRole('button', { name: 'Pidä tauko', exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('heading', { name: 'Tauko', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Jatka ajoa' }).click()
  await page.keyboard.down('ArrowRight')
  await page.keyboard.down('ArrowUp')
  await advance(18)
  await page.keyboard.up('ArrowRight')
  const retry = page.getByRole('button', { name: 'Yritä uudelleen' })
  await page.evaluate(() => {
    for (let i = 0; i < 150 && document.getElementById('review').hidden; i++) window.advance(8)
  })
  await page.keyboard.up('ArrowUp')
  await retry.waitFor()
  const outcome = await page.locator('#title').innerText()
  await page.getByRole('heading', { name: 'Väistä oikealta tulevaa' }).waitFor()
  await page.getByRole('button', { name: 'Katso uusinta' }).click()
  await page.getByRole('button', { name: 'Näytä virhehetki' }).click()
  await advance(1)
  const eventTick = Number(await page.locator('#timeline').inputValue())
  if (eventTick <= 0) throw new Error('Missing replay event')
  await page.getByRole('button', { name: 'Vaihda ohjaamoon' }).click()
  await advance(1)
  await page.locator('#cockpit').waitFor({ state: 'visible' })
  await page.getByRole('button', { name: 'Vaihda yläkuvaan' }).click()
  await page.locator('#timeline').focus()
  await page.keyboard.press('Home')
  if (Number(await page.locator('#timeline').inputValue()) !== 0) throw Error('Replay did not rewind')
  await page.getByRole('button', { name: 'Toista' }).click()
  await advance(16)
  if (Number(await page.locator('#timeline').inputValue()) <= 0) throw Error('Replay did not advance')
  await page.getByRole('button', { name: 'Palaa palautteeseen' }).click()
  await retry.click()
  await page.keyboard.down('ArrowDown')
  await advance(270)
  // Every junction grades the left-right scan, so look both ways while waiting.
  for (const side of ['ArrowLeft', 'ArrowRight']) {
    await page.keyboard.down(side)
    await advance(42)
    await page.keyboard.up(side)
  }
  await advance(46)
  await page.keyboard.up('ArrowDown')
  await page.evaluate(() => {
    const speed = document.getElementById('speed')
    const limit = Number(document.getElementById('speed-limit').textContent)
    const gas = down => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code:'ArrowUp', bubbles:true }))
    let held = false
    for (let i = 0; i < 150 && document.getElementById('review').hidden; i++) {
      const press = Number(speed.textContent) < limit - 3
      if (held !== press) gas(held = press)
      window.advance(8)
    }
    gas(false)
  })
  await retry.waitFor()
  const events = await page.locator('#rule-events').innerText()
  if (events.trim()) throw Error('Unexpected events on retry: ' + events)
  await page.getByRole('heading', { name: 'Tilaa oikealta tulevalle' }).waitFor()
  await page.getByRole('button', { name: 'Katso esimerkkivirhe' }).click()
  await page.getByRole('heading', { name: 'Esimerkkiajo' }).waitFor()
  await page.getByRole('button', { name: 'Palaa palautteeseen' }).click()
  await page.getByRole('heading', { name: 'Tilaa oikealta tulevalle' }).waitFor()
  return { outcome, eventTick, clean: await page.locator('#title').innerText() }
}
