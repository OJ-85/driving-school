// Observe the production Web Audio graph and actual canvas backing size.
async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {settings:'Asetukset', close:'Sulje', quality:'Kuvanlaatu', mirrors:'Peilien laatu', sound:'Ääni', volume:'Äänenvoimakkuus', preview:'Kuuntele reittiohje', caption:'Aja Koivukatua', indicators:'Vilkun ääni', navigation:'Puhutut reittiohjeet', reduced:'pienentää piirtoresoluutiota', instructor:'Opettaja', comments:'Huomautukset harjoitusajossa', serious:'Vain vakavat virheet ja vaaratilanteet', session:'sulkemiseen asti'},
    sv: {settings:'Inställningar', close:'Stäng', quality:'Bildkvalitet', mirrors:'Spegelkvalitet', sound:'Ljud', volume:'Volym', preview:'Lyssna på en väganvisning på finska', caption:'Kör längs Koivukatu', indicators:'Blinkersljud', navigation:'Talade vägvisningar på finska', reduced:'sänker upplösningen', instructor:'Lärare', comments:'Kommentarer under övningskörning', serious:'Endast allvarliga fel och farliga situationer', session:'stänger sidan'},
    en: {settings:'Settings', close:'Close', quality:'Graphics quality', mirrors:'Mirror quality', sound:'Audio', volume:'Volume', preview:'Play a route instruction in Finnish', caption:'Drive along Koivukatu', indicators:'Indicator sound', navigation:'Spoken directions in Finnish', reduced:'reduces the rendering resolution', instructor:'Instructor', comments:'Comments during practice drives', serious:'Serious mistakes and hazards only', session:'close this page'},
  }
  const copy = labels[language]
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
    const dialog = page.getByRole('dialog',{name:copy.settings,exact:true})
    const close = () => dialog.getByRole('button',{name:copy.close}).click()
    const quality = dialog.getByLabel(copy.quality,{exact:true})
    const volume = dialog.getByLabel(copy.volume,{exact:true})
    const ratio = async low => page.waitForFunction(low => {
      const canvas = document.querySelector('canvas')
      return Math.abs(canvas.width/canvas.clientWidth-(low ? 0.75 : 1)) < 0.01
    }, low)
    const check = (v, message) => { if (!v) throw new Error(message) }
    const level = value => volume.evaluate((slider, v) => { slider.value = v; slider.dispatchEvent(new Event('input',{bubbles:true})) }, String(value))

    await button('Asetukset').click()
    await page.locator('#settings-language').selectOption(language)
    await dialog.getByText(copy.instructor, {exact:true}).click()
    const instructor = dialog.getByLabel(copy.comments)
    const rejectNextSave = key => page.evaluate(expected => {
      const save = Storage.prototype.setItem
      Storage.prototype.setItem = function(key, value) {
        if (key === expected) {
          Storage.prototype.setItem = save
          throw new DOMException('Simulated storage error', 'SecurityError')
        }
        return save.call(this, key, value)
      }
    }, key)
    await rejectNextSave('ajovuoro.instructor-level')
    await instructor.selectOption('off')
    await page.locator('#instructor-status').getByText(copy.session, {exact:false}).waitFor()
    await instructor.selectOption({label:copy.serious})
    check(!await page.locator('#instructor-status span').isVisible(), 'Instructor save warning remained after retry')
    await page.locator('[data-media-text="graphics"]').click()
    await quality.selectOption('low')
    await dialog.getByLabel(copy.mirrors).selectOption('low')
    await ratio(true)
    await page.locator('#graphics-status').filter({hasText:copy.reduced}).waitFor()
    await dialog.getByText(copy.sound,{exact:true}).click()
    await rejectNextSave('ajovuoro.media')
    await level(30)
    await page.locator('#media-status').filter({hasText:copy.session}).waitFor()
    await level(45)
    check(!await page.locator('#media-status').textContent(), 'Media save warning remained after retry')
    await button(copy.preview).click()
    await page.waitForFunction(() => {
      const probe = window.soundProbe
      if (!probe.analyser || probe.voices !== 1) return false
      const wave = new Float32Array(probe.analyser.fftSize)
      probe.analyser.getFloatTimeDomainData(wave)
      return wave.some(sample => Math.abs(sample)>0.01) && Math.abs(probe.master.gain.value-0.45)<0.01
    })
    const alternate = language === 'en' ? 'sv' : 'en'
    const caption = page.locator('#voice-sample-caption')
    await caption.filter({hasText:copy.caption}).waitFor()
    await page.locator('#settings-language').selectOption(alternate)
    await caption.filter({hasText:labels[alternate].caption}).waitFor()
    await page.locator('#settings-language').selectOption(language)
    check(await volume.inputValue() === '45' && await page.evaluate(() => window.soundProbe.voices === 1), 'Language change altered volume or restarted speech')
    await close()
    await page.waitForFunction(() => window.soundProbe.stops > 0)
    await page.reload()
    await ratio(true)
    check(await page.locator('#mirror-quality').inputValue() === 'low','Mirror settings lost')
    await button(copy.settings).click()
    check(await instructor.inputValue() === 'serious', 'Instructor preference lost on reload')
    await quality.selectOption('auto')
    await ratio(false)
    await dialog.getByText(copy.sound,{exact:true}).click()
    check(await volume.inputValue() === '45','Saved volume lost')
    await dialog.getByLabel(copy.indicators).uncheck()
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
    await button(copy.settings).click()
    await page.evaluate(() => { window.slowGraphics = false })
    await dialog.getByLabel(copy.indicators).check()
    await dialog.getByLabel(copy.navigation).uncheck()
    await close()
    await button('Jatka ajoa').click()
    await page.waitForFunction(() => window.soundProbe.ticks >= 2)
    check(await page.evaluate(() => window.soundProbe.voices === 1), 'Disabled navigation restarted')
    await button(copy.settings).click()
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
