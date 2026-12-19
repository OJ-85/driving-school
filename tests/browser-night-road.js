// Drive the rural encounter with real keyboard actions and reopen the saved sighting.
async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const copy = {
    fi:{dip:'Lähivalot', spot:'Jalankulkija havaittu', marker:'Jalankulkija havaittu', success:'Turvallinen kohtaaminen pimeässä', high:'Kaukovalot', saved:'Tallennettu uusinta', glare:'saattoivat häikäistä vastaantulijaa', missed:'jäi havaitsematta'},
    sv:{dip:'Halvljus', spot:'Du har sett den gående', marker:'Fotgängaren observerad', success:'Säkert möte i mörker', high:'Helljus', saved:'Sparad repris', glare:'kunde blända en mötande förare', missed:'Fotgängaren upptäcktes inte'},
    en:{dip:'Dipped headlights', spot:'Pedestrian spotted', marker:'Pedestrian spotted', success:'Oncoming traffic passed safely in the dark', high:'Main beam', saved:'Saved replay', glare:'could have dazzled an oncoming driver', missed:'Pedestrian not spotted'},
  }[language]
  const context = await root.context().browser().newContext({viewport:{width:960,height:640}})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks*1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    await page.goto(root.url())
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling:25})
    await page.locator('#settings-language').evaluate((select, lang) => { select.value = lang; select.dispatchEvent(new Event('change', {bubbles:true})) }, language)
    await page.locator('#exercise').selectOption('metsatie-night-meeting')
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const start = async () => {
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      await click('primary')
    }
    await start()
    await page.keyboard.down('ArrowUp')
    const beams = await page.evaluate(dip => {
      const beam = document.getElementById('beam')
      const canvas = document.querySelector('canvas')
      function sample() {
        const image = document.createElement('canvas')
        image.width = 120
        image.height = 80
        const ctx = image.getContext('2d')
        ctx.drawImage(canvas,0,0,120,80)
        const {data} = ctx.getImageData(48,35,24,11)
        let sum = 0
        for (let i=0; i<data.length; i+=4) sum += data[i]+data[i+1]+data[i+2]
        return sum
      }
      window.advanceFrame()
      const high = sample()
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyH'}))
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyH'}))
      window.advanceFrame()
      if (beam.textContent !== dip) throw Error('Headlight switch did not dip the beams')
      return { high,low:sample() }
    },copy.dip)
    if (beams.high <= beams.low*1.1) throw Error('High beams failed to illuminate the road: '+JSON.stringify(beams))
    // Keep beam samples and key presses exact. Let the browser present between batches.
    const advance = async n => {
      for (let i=0; i<n; i+=80) await page.evaluate(ticks => {
        for (let j=0; j<ticks; j+=8) window.advanceFrame(Math.min(8,ticks-j))
      }, Math.min(80,n-i))
    }
    await advance(590)
    await page.keyboard.press('h')
    await advance(1)
    await page.keyboard.press('f')
    await advance(1)
    if (!(await page.locator('#description').textContent()).includes(copy.spot)) throw Error('Missing sighting')
    await advance(460)
    await page.keyboard.up('ArrowUp')
    await page.getByRole('heading',{name:copy.success}).waitFor()
    await page.locator('#history-save-status').waitFor({state:'hidden'})
    await click('review')
    const sighting = await page.locator('#observations option').filter({hasText:copy.marker}).getAttribute('value')
    async function jump(key) {
      const row=page.locator('#junction-guide button[data-moment="'+key+'"]')
      await row.evaluate(node=>{node.click();window.advanceFrame()})
      if(await row.getAttribute('aria-current')!=='time') throw Error('Wrong night marker '+key)
      return Number(await page.locator('#timeline').inputValue())
    }
    const path=id=>page.locator('#'+id).getAttribute('d')
    const reading=()=>page.locator('#shared-reading').innerText()
    async function guide(saved) {
      if(await page.locator('#junction-guide').getAttribute('lang')!==language) throw Error('Wrong night guide language')
      const zone=await jump('glare-zone'),dipped=await path('night-beam')
      if(!dipped || !await path('night-car') || !(await reading()).includes('3–32\u00a0m') || !await path('night-oncoming')) throw Error('Missing dipped beam')
      const met=await jump('met'),seen=await jump('spotted')
      if(!(zone<met && met<seen) || String(seen)!==sighting || dipped===await path('night-beam') ||
        !(await reading()).includes('3–85\u00a0m') || !await path('trace-traffic-future')) throw Error('Lost sighting or beam range')
      if(!saved && process.env.NIGHT_SCREENSHOTS) {
        await page.locator('#junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
        await page.screenshot({path:'output/night-'+language+'.png'})
      }
      return [zone,met,seen].join(',')
    }
    async function seek() {
      await page.locator('#observations').selectOption(sighting)
      if (await page.locator('#timeline').inputValue() !== sighting || !(await page.locator('#timestamp').textContent()).includes(copy.high))
        throw Error('Lost sighting or beam state')
    }
    const marks=await guide(false)
    await seek()
    await click('primary')
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await page.reload()
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling:25})
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:copy.saved}).waitFor()
    if(await guide(true)!==marks) throw Error('Saved meeting times changed')
    await seek()
    await page.reload()
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling:25})
    await page.locator('#exercise').selectOption('metsatie-night-meeting')
    await start()
    await page.keyboard.down('ArrowUp')
    await advance(1050)
    await page.keyboard.up('ArrowUp')
    await click('review')
    const events = page.locator('#rule-events')
    async function checkSources(list) {
      const risk=list.locator('li').filter({hasText:copy.glare})
      const link=risk.locator('a')
      const provision={fi:'49 § 3 mom. 2 kohta',sv:'49 § 3 mom. 2 punkten',en:'section 49, subsection 3, point 2'}[language]
      if(!(await link.innerText()).includes(provision) || await link.getAttribute('hreflang')!==(language==='sv'?'sv':'fi') ||
        !(await risk.textContent()).includes('82') || await risk.locator('time[datetime="2026-12-19"]').count()!==1)
        throw Error('Missing glare risk reference or exercise distance')
      const missed=list.locator('li').filter({hasText:copy.missed})
      if(await missed.count()!==1 || await missed.locator('a,time').count()) throw Error('Incorrect observation task reference')
    }
    await checkSources(events)
    await events.getByRole('button',{name:copy.glare}).evaluate(node => node.click())
    const glare = Number(await page.locator('#timeline').inputValue())
    await events.getByRole('button',{name:copy.missed}).evaluate(node => node.click())
    const missed = Number(await page.locator('#timeline').inputValue())
    if (!(missed > glare && glare > 0)) throw Error('Review did not seek to distinct events')
    if(await jump('glare')!==glare || await page.locator('#night-oncoming').getAttribute('stroke')!=='#ff694b' ||
      await jump('missed')!==missed) throw Error('Guide and feedback events differ')
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await page.locator('#startup').waitFor({state:'hidden'})
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await checkSources(page.locator('#saved-events'))
    await click('history-replay')
    await page.locator('#replay-tools').waitFor()
    await checkSources(events)
    if(await jump('glare')!==glare || await jump('missed')!==missed) throw Error('Saved night event times changed')
    return {beams,sighting,glare,missed,marks}
  } finally {await context.close()}
}
