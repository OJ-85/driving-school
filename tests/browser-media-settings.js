// Observe the production Web Audio graph and actual canvas backing size.
async root => {
  const context = await root.context().browser().newContext({ viewport:{width:1280,height:720}, deviceScaleFactor:1 })
  try {
    await context.addInitScript(() => {
      const probe = window.soundProbe = { voices:0, ticks:0, stops:0 }
      const connect = AudioNode.prototype.connect
      AudioNode.prototype.connect = function(...args) {
        const result = connect.apply(this,args)
        if (this instanceof GainNode && args[0] === this.context.destination) {
          probe.master = this
          probe.analyser = this.context.createAnalyser()
          connect.call(this,probe.analyser)
        }
        return result
      }
      for (const [type, method, field] of [[AudioBufferSourceNode,'start','voices'],[AudioBufferSourceNode,'stop','stops'],[OscillatorNode,'start','ticks']]) {
        const original = type.prototype[method]
        type.prototype[method] = function(...args) {
          if (this instanceof OscillatorNode ? this.type === 'triangle' : !this.loop) probe[field]++
          return original.apply(this,args)
        }
      }
      let synthetic = 0
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = callback => raf(time => {
        if (window.slowGraphics) synthetic = (synthetic || time) + 60
        callback(window.slowGraphics ? synthetic : time)
      })
    })
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    await page.goto(root.url())
    const button = name => page.getByRole('button',{name,exact:true})
    const dialog = page.getByRole('dialog',{name:'Asetukset',exact:true})
    const close = () => dialog.getByRole('button',{name:'Sulje'}).click()
    const quality = dialog.getByLabel('Kuvanlaatu',{exact:true})
    const volume = dialog.getByLabel('Äänenvoimakkuus',{exact:true})
    const ratio = async low => page.waitForFunction(low => {
      const canvas = document.querySelector('canvas')
      return Math.abs(canvas.width/canvas.clientWidth-(low ? 0.75 : 1)) < 0.01
    }, low)
    const check = (v, message) => { if (!v) throw new Error(message) }
    const level = value => volume.evaluate((slider, v) => { slider.value = v; slider.dispatchEvent(new Event('input',{bubbles:true})) }, String(value))

    await button('Asetukset').click()
    await quality.selectOption('low')
    await dialog.getByLabel('Peilien laatu').selectOption('low')
    await ratio(true)
    await dialog.getByText('Ääni',{exact:true}).click()
    await level(45)
    await button('Kuuntele reittiohje').click()
    await page.waitForFunction(() => {
      const probe = window.soundProbe
      if (!probe.analyser || probe.voices !== 1) return false
      const wave = new Float32Array(probe.analyser.fftSize)
      probe.analyser.getFloatTimeDomainData(wave)
      return wave.some(sample => Math.abs(sample)>0.01) && Math.abs(probe.master.gain.value-0.45)<0.01
    })
    await close()
    await page.waitForFunction(() => window.soundProbe.stops > 0)
    await page.reload()
    await ratio(true)
    check(await page.locator('#mirror-quality').inputValue() === 'low','Mirror settings lost')
    await button('Asetukset').click()
    await quality.selectOption('auto')
    await ratio(false)
    await dialog.getByText('Ääni',{exact:true}).click()
    check(await volume.inputValue() === '45','Saved volume lost')
    await dialog.getByLabel('Vilkun ääni').uncheck()
    await close()

    await button('Koeajo').click()
    await button('Aloita koeajo').click()
    await page.locator('[data-cabin="inspect-component"]').click()
    await button('Korjattava ennen ajoa').click()
    await button('Päätä tarkastus').click()
    await button('Aloita osuus').click()
    await page.waitForFunction(() => window.soundProbe.voices === 1)
    await page.locator('#description').filter({hasText:'Aja Koivukatua ja seuraa päätietä varikolle.'}).waitFor()
    await page.keyboard.press('x')
    await page.locator('#indicator').filter({hasText:'Oikea'}).waitFor()
    await page.evaluate(() => { window.slowGraphics = true })
    await ratio(true)
    check(await page.evaluate(() => window.soundProbe.ticks === 0 && window.soundProbe.voices === 1), 'Muted indicator or duplicate navigation')
    await button('Asetukset').click()
    await page.evaluate(() => { window.slowGraphics = false })
    await dialog.getByLabel('Vilkun ääni').check()
    await dialog.getByLabel('Puhutut reittiohjeet').uncheck()
    await close()
    await button('Jatka ajoa').click()
    await page.waitForFunction(() => window.soundProbe.ticks >= 2)
    check(await page.evaluate(() => window.soundProbe.voices === 1), 'Disabled navigation restarted')
    await button('Asetukset').click()
    await level(0)
    await close()
    const tally = await page.evaluate(() => window.soundProbe.ticks)
    await button('Jatka ajoa').click()
    await page.waitForTimeout(780)
    check(await page.evaluate(() => window.soundProbe.ticks) === tally,'Zero volume played an indicator')
    return { decodedPreview:true, audibleWaveform:true, normalAndReducedCanvas:true, automaticReduction:true,
      navigationWithCaptions:true, indicatorSwitch:true, muted:true, persisted:true }
  } finally { await context.close() }
}
