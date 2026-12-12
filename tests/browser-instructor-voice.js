async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      const probe = window.instructorAudio = { captions:[], stops:0 }
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (this.loop) return start.apply(this,args)
        probe.captions.push(document.getElementById('instructor-remark').textContent)
        probe.analyser = this.context.createAnalyser()
        this.connect(probe.analyser)
        return start.apply(this,args)
      }
      const stop = AudioBufferSourceNode.prototype.stop
      AudioBufferSourceNode.prototype.stop = function(...args) {
        if (!this.loop) probe.stops++
        return stop.apply(this,args)
      }
    })
    const page = await context.newPage()
    const requests = []
    page.on('request', r => { if (r.url().includes('.mp3')) requests.push(r.url()) })
    await page.goto(root.url())
    const button = name => page.getByRole('button',{name,exact:true})
    const settings = async () => {
      await button('Asetukset').click()
      if (!await page.locator('#sound-instructor').isVisible()) await page.locator('#settings').getByText('Ääni',{exact:true}).click()
    }
    const roadRemark = async caption => {
      const strip = page.locator('#road-caption')
      if (!await strip.isVisible() || await strip.locator('.speaker').textContent() !== 'Opettaja' ||
          !(await strip.locator('.caption-text').innerText()).includes(caption)) throw Error('Expected '+caption+' over the road, saw '+await strip.textContent())
    }
    const audible = async caption => {
      await page.waitForFunction(caption => {
        const probe = window.instructorAudio
        if (!probe.captions.at(-1)?.includes(caption)) return false
        const wave = new Float32Array(probe.analyser.fftSize)
        probe.analyser.getFloatTimeDomainData(wave)
        return wave.some(sample => Math.abs(sample) > 0.01)
      }, caption)
    }
    await settings()
    await page.locator('#sound-navigation').uncheck()
    await page.locator('#sound-indicators').uncheck()
    await button('Sulje').click()
    await button('Opetuspolku').click()
    await button('Aloita tehtävä').click()
    await audible('Valmistele ohjaamo lähtöä varten.')
    await roadRemark('Valmistele ohjaamo lähtöä varten.')
    await settings()
    if (await page.locator('#instructor-remark').textContent() || !await page.evaluate(() => window.instructorAudio.stops)) {
      throw new Error('Pausing left the caption or audio active')
    }
    await page.reload()
    const school = async () => {
      await page.locator('#solo-mode').click()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-school-zone')
      await button('Aloita harjoitus').click()
      await page.keyboard.down('ArrowUp')
      await page.locator('#instructor-remark').filter({hasText:'Kevennä kaasua ajoissa'}).waitFor()
      await page.keyboard.up('ArrowUp')
    }
    await school()
    await audible('Kevennä kaasua ajoissa ja jarruta tarvittaessa.')
    if (!requests.some(url => url.includes('school-zone-limit')) || !requests.some(url => url.includes('lesson-1'))) {
      throw new Error('Missing Finnish recording')
    }
    await settings()
    await page.locator('#sound-instructor').uncheck()
    await button('Sulje').click()
    await page.reload()
    requests.length = 0
    await school()
    await page.waitForTimeout(300)
    await roadRemark('Kevennä kaasua ajoissa')
    if (requests.length || await page.evaluate(() => window.instructorAudio.captions.length)) throw new Error('Muted instructor played audio')
    return { lessonOpening:true, liveCorrection:true, audibleSamples:true, captionsWhileMuted:true, pause:true }
  } finally { await context.close() }
}
