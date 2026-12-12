async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      const probe = window.driveProbe = {engines: 0, loops: 0}
      const original = AudioNode.prototype.connect
      AudioNode.prototype.connect = function(...args) {
        const to = args[0]
        if (to instanceof GainNode && this instanceof BiquadFilterNode && this.type === 'bandpass' && !probe.tires) probe.tires = to
        // The master gain reaches the speakers through a limiter.
        if ((this instanceof GainNode || this instanceof DynamicsCompressorNode) && to === this.context.destination) {
          const analyser = this.context.createAnalyser()
          original.call(this, analyser)
          const data = new Float32Array(analyser.fftSize)
          probe.peak = () => {
            analyser.getFloatTimeDomainData(data)
            return data.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0)
          }
        }
        return original.apply(this, args)
      }
      const start = OscillatorNode.prototype.start
      OscillatorNode.prototype.start = function(...args) {
        if (this.type === 'custom') { probe.engine = this; probe.engines++ }
        return start.apply(this, args)
      }
      const play = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (this.loop) probe.loops++
        return play.apply(this, args)
      }
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', {name, exact:true})
    const settings = async () => {
      await button('Asetukset').click()
      if (!await page.locator('#sound-driving').isVisible()) await page.locator('#settings').getByText('Ääni',{exact:true}).click()
    }
    await settings()
    for (const id of ['instructor','navigation','indicators']) await page.locator('#sound-' + id).uncheck()
    await button('Sulje').click()
    await page.getByLabel('Valitse harjoitus').selectOption('course-start-stop')
    await button('Aloita harjoitus').click()
    await page.waitForFunction(() => window.driveProbe.engines === 1 && window.driveProbe.loops === 1 &&
      window.driveProbe.peak() > 0.01 && window.driveProbe.tires.gain.value === 0)
    await page.keyboard.down('ArrowDown')
    await page.keyboard.press('8')
    await page.locator('#gear').filter({hasText:'D'}).waitFor()
    await page.keyboard.up('ArrowDown')
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => window.driveProbe.engine.frequency.value > 53 && window.driveProbe.tires.gain.value > 0.015)
    await page.keyboard.up('ArrowUp')
    await button('Pidä tauko').click()
    await page.waitForFunction(() => window.driveProbe.peak() < 0.0001)
    await button('Jatka ajoa').click()
    await page.waitForFunction(() => window.driveProbe.engines === 2 && window.driveProbe.peak() > 0.01)
    await settings()
    await page.locator('#sound-driving').uncheck()
    await button('Sulje').click()
    await button('Jatka ajoa').click()
    await page.waitForTimeout(300)
    const muted = await page.evaluate(() => window.driveProbe.loops === 2 && window.driveProbe.peak() < 0.0001)
    if (!muted) throw Error('Driving sounds continued after mute')
    await page.reload()
    await settings()
    if (await page.locator('#sound-driving').isChecked()) throw Error('Driving sound preference lost')
    return {idleAudible:true, throttleAndRolling:true, pauseSilent:true, resumeAudible:true, mutePersisted:true}
  } finally { await context.close() }
}
