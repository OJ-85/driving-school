async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:800},deviceScaleFactor:1})
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advance = (ticks=1) => {
        time += ticks*(1000/60+0.000001)
        const work = pending
        pending = []
        work.forEach(fn=>fn(time))
      }
    })
    const page = await ctx.newPage()
    const language = await root.evaluate(() => new URL(location.href).searchParams.get('checkLanguage') || 'fi')
    const copy = {
      fi: {controls:'Havainnot ja hallintalaitteet', cockpit:'Vaihda ohjaamoon', saved:'Tallennettu uusinta', reminder:'Sumuvalot selkeällä säällä',
        changes:['Etusumuvalot päälle','Takasumuvalo päälle','Etusumuvalot pois','Takasumuvalo pois']},
      sv: {controls:'Observationer och reglage', cockpit:'Visa från förarplatsen', saved:'Sparad repris', reminder:'Dimljus i klart väder',
        changes:['Främre dimljus på','Bakre dimljus på','Främre dimljus av','Bakre dimljus av']},
      en: {controls:'Observations and controls', cockpit:'Switch to driver view', saved:'Saved replay', reminder:'Fog lights in clear weather',
        changes:['Front fog lights on','Rear fog light on','Front fog lights off','Rear fog light off']},
    }[language]
    const lights = {fi:['Etusumuvalot','Takasumuvalo'],sv:['Dimstrålkastare','Dimbakljus'],en:['Front fog lights','Rear fog light']}[language]
    await page.goto(root.url())
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    const click = id => page.locator('#'+id).evaluate(b=>b.click())
    const frame = () => page.evaluate(()=>window.advance())
    await click('open-settings')
    await page.locator('#graphics-quality').selectOption('standard')
    await page.getByText('Näppäimet',{exact:true}).evaluate(b=>b.click())
    await page.getByLabel('Etusumuvalot',{exact:true}).selectOption('KeyL')
    await page.locator('#settings-language').evaluate((select,value)=>{
      select.value=value
      select.dispatchEvent(new Event('change',{bubbles:true}))
    },language)
    await page.locator('#settings form[method="dialog"] button').evaluate(b=>b.click())
    await page.locator('#exercise').selectOption('koivula-pedestrian-fog')
    const note = page.locator('#control-note')
    const help = {fi:'Etusumuvalot (L)',sv:'Dimstrålkastarna (L)',en:'The front fog lights (L)'}[language]
    if (await note.getAttribute('lang')!==language || !(await note.innerText()).includes(help) || !(await note.innerText()).includes('(J)')) throw Error('Missing localized fog instructions or remapped key')
    for (const [i,id] of ['front-fog','rear-fog'].entries()) {
      if (await page.locator('#'+id).textContent()!==lights[i] || await page.locator('#'+id).getAttribute('lang')!==language) throw Error('Wrong fog light label')
    }
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await frame()
    await page.keyboard.down('ArrowDown')
    await page.evaluate(()=>{for(let i=0;i<32;i++) window.advance(8)})
    if (await page.locator('#speed').innerText() !== '0') throw Error('Car must be stopped')

    const sample = () => page.evaluate(() => {
      window.advance()
      const canvas = document.querySelector('.viewport > canvas')
      const capture = document.createElement('canvas')
      capture.width = 320; capture.height = 200
      const g = capture.getContext('2d')
      g.drawImage(canvas,0,0,320,200)
      const road = g.getImageData(84,108,152,52).data
      let level = 0, hash = 0
      for (let i=0; i<road.length; i+=4) {
        level += road[i+1]
        hash = Math.imul(hash,31)+road[i+1] | 0
      }
      // In the overhead review the stationary car is south of the crossing.
      const behind = g.getImageData(132,149,50,45).data
      let red = 0
      for (let i=0; i<behind.length; i+=4) red += Math.max(0,behind[i]-behind[i+1]-18)
      return {road:level*4/road.length,hash,red}
    })
    const status = async (front,rear) => {
      if (await page.locator('#front-fog').isVisible() !== front || await page.locator('#rear-fog').isVisible() !== rear)
        throw Error('Wrong instrument lights')
    }
    const base = await sample()
    const readings = []
    const changes = [['l',true,false],['j',true,true],['l',false,true],['j',false,false]]
    for (const [key,front,rear] of changes) {
      await page.keyboard.press(key)
      readings.push(await sample())
      if ((await page.locator('#instructor-remark').textContent()).includes(copy.reminder)) throw Error('Clear-weather reminder in fog')
      await status(front,rear)
    }
    if (readings[0].road < base.road+2 || readings[2].road > base.road+1)
      throw Error('Near-road brightness: '+JSON.stringify([base,...readings]))
    await page.keyboard.up('ArrowDown')
    await page.keyboard.down('ArrowUp')
    await page.evaluate(()=>{for(let i=0;i<180 && document.getElementById('review').hidden;i++) window.advance(8)})
    await page.keyboard.up('ArrowUp')
    await click('review')
    const log = page.getByLabel(copy.controls)
    const verify = async () => {
      if (await page.locator('#fog-light-feedback').isVisible()) throw Error('Clear-weather advice in fog replay')
      await log.waitFor()
      if (await page.locator('#camera').textContent() === copy.cockpit) await click('camera')
      const seek = async (i,overhead=false) => {
        const match = log.locator('option').filter({hasText:copy.changes[i]})
        await log.selectOption(await match.getAttribute('value'))
        if (overhead) await click('camera')
        return sample()
      }
      for (const i of [3,0,2,1]) {
        const actual = await seek(i)
        await status(changes[i][1],changes[i][2])
        if (actual.hash !== readings[i].hash) throw Error('Recorded beam differs at '+copy.changes[i])
      }
      const rearOn = await seek(1,true), rearOff = await seek(0,true)
      if (rearOn.red <= rearOff.red+25) throw Error('Exterior rear lamp: '+JSON.stringify({rearOn,rearOff}))
      return rearOn.red-rearOff.red
    }
    await verify()
    await page.reload()
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:copy.saved}).waitFor()
    const rearLamp = await verify()
    await page.setViewportSize({width:360,height:780})
    await log.selectOption(await log.locator('option').filter({hasText:copy.changes[1]}).getAttribute('value'))
    await frame()
    await status(true,true)
    const viewport = await page.locator('.viewport').boundingBox()
    for (const id of ['front-fog','rear-fog','speed']) {
      const field = await page.locator('#'+id).boundingBox()
      if (field.x < viewport.x || field.x+field.width > viewport.x+viewport.width+1) throw Error('Clipped dashboard field: '+id)
    }
    return {language,roadOff:base.road,roadOn:readings[0].road,rearLamp,independentSwitches:true,archiveMatched:true}
  } finally { await ctx.close() }
}
