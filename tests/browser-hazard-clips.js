// Run real cockpit clips with a controllable display clock, including pause, scoring and saved mastery.
async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      window.sirenEvents = []
      for (const method of ['start','stop']) {
        const original = OscillatorNode.prototype[method]
        OscillatorNode.prototype[method] = function(...args) {
          if (this.type === 'triangle') window.sirenEvents.push(method)
          return original.apply(this,args)
        }
      }
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceClip = ticks => {
        // Stop exactly at each reaction or seek. Between observations sample
        // up to eight ticks per paint, below the 150 ms catch-up limit.
        for (let i=0; i<ticks; i+=8) {
          time += Math.min(8,ticks-i)*(1000/60+0.000001)
          const work = pending
          pending = []
          work.forEach(fn => fn(time))
        }
      }
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const advance = ticks => page.evaluate(ticks => window.advanceClip(ticks),ticks)
    const result = () => page.locator('#clip-result').textContent()
    const assert = (ok,message) => { if (!ok) throw Error(message) }
    const start = async () => {
      await page.waitForFunction(() => !document.getElementById('clip-start').disabled,null,{polling:25})
      await click('clip-start')
    }
    await page.getByLabel('Valitse harjoitus').selectOption('metsatie-night-meeting')
    await click('open-clips')
    await advance(1)
    await start()
    await advance(20)
    await click('clip-pause')
    await advance(250)
    assert(await page.locator('#clip-react').isDisabled(),'Pause accepted input')
    await click('clip-pause')
    await advance(150)
    await page.keyboard.press('f')
    const registered = await page.locator('#clip-status').textContent()
    await advance(15)
    await page.keyboard.press('f')
    assert(await page.locator('#clip-status').textContent() === registered,'Second tap overwrote the first')
    await advance(150)
    assert(await result() === 'Havaitsit vaaran ajoissa','Timely school response')
    await click('clip-response')
    const reaction = Number(await page.locator('#clip-seek').inputValue())
    assert(reaction === 170,'Wrong presented frame: '+reaction)
    await click('clip-cue')
    assert(await page.locator('#clip-seek').inputValue() === '142','School cue')
    await start()
    await advance(10)
    await click('clip-react')
    await advance(320)
    assert(await result() === 'Havainto ennen vaaran kehittymistä','Early response')

    await page.locator('#clip-select').selectOption('koivukatu-1')
    await start()
    await advance(244)
    assert(await result() === 'Havainto jäi tekemättä','Missed junction')
    assert(await page.locator('#clip-response').isHidden(),'Unexpected response marker')
    await click('clip-cue')
    const visibleCar = await page.evaluate(() => {
      window.advanceClip(1)
      const sample = document.createElement('canvas')
      sample.width = 400
      sample.height = 300
      const ctx = sample.getContext('2d')
      ctx.drawImage(document.querySelector('canvas'),0,0,400,300)
      const {data} = ctx.getImageData(0,115,180,55)
      let bluePixels = 0
      for (let i=0; i<data.length; i+=4) {
        if (data[i+2]>data[i]+50 && data[i+1]>data[i]+35 && data[i+2]<150) bluePixels++
      }
      return bluePixels
    })
    assert(visibleCar > 20 && await page.locator('#gaze').textContent() === 'Oikealle','Priority car hidden at cue')
    await page.locator('#clip-select').selectOption('metsatie-1')
    await start()
    await advance(390)
    await click('clip-react')
    await advance(55)
    assert(await result() === 'Havainto tuli myöhään','Late night response')
    await click('clip-cue')
    await advance(1)
    assert(await page.locator('#clip-seek').inputValue() === '138' && await page.locator('#beam').textContent() === 'Kaukovalot','Trimmed night cue')
    const newClips = [
      ['asemakatu-oikealta-ohi',109], ['asemanaukio-ulkokaistan-auto',51-10],
      ['soratie-uran-lahestyminen',1043-943], ['koivukatu-sateessa-vasemmalta',126-53],
      ['koivukatu-huuruinen-lahto',95-20], ['koivukatu-sumu-ajolinjalla',170-55], ['koivukatu-vastavalo-keskiviiva',329-100],
      ['koivukatu-lumivallin-ohi',361-174], ['koivukatu-stopin-jalkeen',515-304],
      ['harjuntie-lahikaista',226-80], ['harjuntie-kauempi-kaista',230-70],
      ['koivukatu-taskusta',136-15], ['rata-pyora-ovella',245-112],
      ['rantavayla-rinnalla',121], ['rantavayla-sulkeutuva-vali',852-650],
      ['koivukatu-sohjoreuna',108-10], ['koivukatu-lehtijarrutus',174-45],
      ['pihlajapiha-askel',796-245], ['kauppakuja-ajolinja',387-93], ['pyorakuja-pollarit',486-96],
      ['asemakatu-vetoketju',276-20], ['puistoympyra-tulo',160-65], ['peltotie-ohitusvali',121-10], ['peltotie-perakkaiset',280-147],
      ['peltotie-puhelin',150-60], ['peltotie-kutsukortti',192-100], ['peltotie-vireys',90-8],
      ['koivukatu-ambulanssi',221-80], ['asemakatu-ohittava-ambulanssi',516-18],
      ['metsatie-peura',287-168], ['metsatie-poro',284-170],
      ['koivukatu-keltainen',120-10], ['pihlajakatu-kavennus',340-180], ['siltatie-ajolupa',894-745],
      ['ratatie-oikealta',486-405], ['ratatie-vaunut',624-515],
      ['torikatu-pysakille',103-10], ['torikatu-pysakilta',120-38], ['lehmustie-kiskot',231-76],
      ['metsatie-hirvi-1',235-140], ['suojatie-ilta-1',108-10], ['suojatie-pakettiauto-1',153-75],
      ['koivukatu-vilkuton',147-60], ['peltotie-jarrutus-1',240-140], ['koivukatu-juokseva-lapsi',138-42], ['lehmustie-oikea-1',205-75], ['lehmustie-vasen-1',302-180],
    ]
    for (const [id,onset] of newClips) {
      await page.locator('#clip-select').selectOption(id)
      const sirenClip = id === 'koivukatu-ambulanssi' || id === 'asemakatu-ohittava-ambulanssi'
      const initialEvents = sirenClip ? await page.evaluate(() => window.sirenEvents.length) : 0
      await start()
      if (sirenClip) {
        await advance(1)
        await click('clip-pause')
        assert(await page.evaluate(offset => window.sirenEvents.slice(offset).join(),initialEvents) === 'start,stop','Siren did not follow clip pause')
        await click('clip-pause')
      }
      assert((await page.locator('#clip-instructions').textContent()).toLowerCase().includes('merkitse hetki'),'Missing targeted cue')
      await advance(onset+10)
      await click('clip-react')
      await advance(Number(await page.locator('#clip-seek').getAttribute('max'))-onset)
      assert(await result() === 'Havaitsit vaaran ajoissa','Incorrect observation window: '+id)
      await click('clip-cue')
      assert(Number(await page.locator('#clip-seek').inputValue()) === onset,'Wrong cue for '+id)
      if (id==='koivukatu-taskusta' || id==='rata-pyora-ovella') {
        await advance(1)
        const onCourse=id==='rata-pyora-ovella'
        assert(await page.locator('#place').textContent()===(onCourse?'Harjoitusrata':'Koivukatu'),'Wrong clip location: '+id)
        assert(await page.locator('#speed-limit').isHidden()===onCourse,'Wrong road limit: '+id)
        assert(await page.locator('#gaze').textContent()===(onCourse?'Vasemmalle':'Vasemman olan yli'),'Wrong observation: '+id)
      }
      if (sirenClip) {
        assert(await page.evaluate(offset => window.sirenEvents.slice(offset).join(),initialEvents) === 'start,stop,start,stop','Siren did not stop at clip end')
      }
      const attentionCue = {'peltotie-puhelin':'Puhelimeen saapui viesti','peltotie-kutsukortti':'Kutsu kesäjuhliin','peltotie-vireys':'Silmäluomet painuvat'}[id]
      if (attentionCue) {
        await advance(1)
        assert(await page.locator('#attention-cue').isVisible() && (await page.locator('#attention-cue').textContent()).includes(attentionCue),'Wrong cockpit cue: '+id)
        assert(await page.locator('#attention-panel button:visible').count() === 0,'Live driving controls in a clip')
      }
      if (id === 'peltotie-jarrutus-1') {
        const counts = await page.evaluate(onset => {
          const seek = document.getElementById('clip-seek')
          const canvas = document.querySelector('canvas'), sample = document.createElement('canvas')
          sample.width = canvas.width
          sample.height = canvas.height
          const ctx = sample.getContext('2d')
          return [onset-1,onset,onset-1].map(tick => {
            seek.value = String(tick)
            seek.dispatchEvent(new Event('input'))
            window.advanceClip(1)
            ctx.drawImage(canvas,0,0)
            const {data} = ctx.getImageData(sample.width*.35,sample.height*.3,sample.width*.3,sample.height*.4)
            let red = 0
            for (let i=0; i<data.length; i+=4) if (data[i]>180 && data[i]-data[i+1]>80 && data[i]-data[i+2]>80) red++
            return red
          })
        },onset)
        assert(counts[1] > counts[0],'Brake lights did not brighten in cockpit view: '+counts)
        assert(counts[2] === counts[0],'Brake lights stayed on after seeking back: '+counts)
      }
    }
    const catalogSize = await page.locator('#clip-select option').count()
    await click('clip-leave')
    assert(await page.getByLabel('Valitse harjoitus').inputValue() === 'metsatie-night-meeting','Lost selected driving exercise')
    await page.reload()
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'),null,{polling:25})
    await click('open-clips')
    await page.locator('#clip-progress').filter({hasText:(1+newClips.length)+'/'+catalogSize}).waitFor()
    return {reaction,scored:['timely','early','missed','late'],saved:await page.locator('#clip-progress').textContent()}
  } finally { await context.close() }
}
