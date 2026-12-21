// Verify the actual WebGL uploads, accessible reference and service-worker copies in the production build.
async root => {
  const context = await root.context().browser().newContext({ viewport:{width:1280,height:800} })
  try {
    await context.addInitScript(() => {
      window.signUploads = new Set()
      for (const method of ['texImage2D','texSubImage2D']) {
        const original = WebGL2RenderingContext.prototype[method]
        WebGL2RenderingContext.prototype[method] = function(...args) {
          const image = args.find(arg => arg instanceof HTMLImageElement)
          if (image) window.signUploads.add(image.src)
          return original.apply(this,args)
        }
      }
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const button = name => page.getByRole('button',{name,exact:true})
    await page.goto(root.url())
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const picker = page.getByLabel('Valitse harjoitus',{exact:true})
    const before = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name))
    if (before.some(url => /\/E24-[\w-]+\.svg$/.test(url))) throw Error('Unused sign downloaded before opening library')
    await button('Liikennemerkit').click()
    const dialog = page.getByRole('dialog',{name:'Liikennemerkit'})
    await dialog.waitFor()
    const rows = dialog.getByRole('listitem')
    if (await rows.count() !== 381) throw Error('Incomplete collection')
    await page.waitForFunction(() => [...document.querySelectorAll('#sign-library img')].every(i => i.complete && i.naturalWidth))
    const all = await dialog.locator('img').evaluateAll(imgs => imgs.map(i => i.src))
    const pictures = await rows.evaluateAll(items => Object.fromEntries(items.map(item => {
      const code = item.querySelector('span').textContent
      const key = ['C32','D10','D11'].includes(code) ? code+'-'+item.textContent.match(/(\d+) km\/h/)[1] : code
      return [key,item.querySelector('img').src]
    })))
    await dialog.getByLabel('Merkkiryhmä').selectOption('A')
    if (await rows.count() !== 44 || !pictures.A27?.includes('.webp')) throw Error('Incomplete warning-sign group')
    await dialog.getByLabel('Merkkiryhmä').selectOption('C')
    if (await rows.count() !== 57 || !pictures['C44.2'] || !pictures.C48) throw Error('Incomplete prohibition-sign group')
    await dialog.getByLabel('Merkkiryhmä').selectOption('D')
    if (await rows.count() !== 28 || !pictures['D10-80'] || !pictures['D11-80']) throw Error('Incomplete mandatory-sign group')
    await dialog.getByLabel('Merkkiryhmä').selectOption('E')
    if (await rows.count() !== 42 || !pictures['E3.5'] || !pictures.E29) throw Error('Incomplete regulatory-sign group')
    await dialog.getByLabel('Merkkiryhmä').selectOption('F')
    if (await rows.count() !== 84 || !pictures.F3?.includes('.webp') || !pictures['F57.2']) throw Error('Incomplete guide-sign group')
    await dialog.getByLabel('Merkkiryhmä').selectOption('G')
    if (await rows.count() !== 46 || !pictures['G11.4'] || !pictures.G42) throw Error('Incomplete service-sign group')
    await dialog.getByLabel('Merkkiryhmä').selectOption('H')
    if (await rows.count() !== 47 || !pictures['H12.14']?.includes('.webp') || !pictures.H27?.includes('.webp') ||
      pictures.H14 || pictures.H15) throw Error('Incorrect supplementary plates')
    await dialog.getByLabel('Merkkiryhmä').selectOption('I')
    if (await rows.count() !== 26 || !pictures['I3.3'] || !pictures.I19) throw Error('Incomplete traffic-control sign group')
    await dialog.getByLabel('Merkkiryhmä').selectOption('B')
    if (await rows.count() !== 7 || !(await rows.allTextContents()).some(t => t.includes('Pakollinen pysäyttäminen'))) throw Error('Priority category')
    await page.keyboard.press('Escape')
    if (await dialog.isVisible() || !(await button('Liikennemerkit').evaluate(el => el === document.activeElement))) throw Error('Dialog focus')
    const external = all.filter(url => !url.startsWith('data:'))
    await page.waitForFunction(async urls => (await Promise.all(urls.map(url => caches.match(url)))).every(Boolean),external)
    const seen = new Set()
    for (const [scenario, signs] of [
      ['koivula-tram-crossing',['E7']], ['koivula-parking-square',['E2']], ['koivula-bus-departure',['E6','C32-40']], ['koivula-stop',['B6']], ['koivula-yield',['B5']], ['koivula-priority-road',['B1','B2']], ['koivula-pedestrian',['E1']],
      ['koivula-roundabout',['D2']], ['koivula-school-zone',['A17','C32-30','C32-40']],
      ['koivula-park-shopping',['C37','C38','E2']],
      ['koivula-parking-disc',['H19.2']],
      ['koivula-zipper',['E30']],
      ['koivula-bus-lane',['E14.1','E9.1','E10.1']],
      ['koivula-cycle-turn',['D5','H23.1','H23.2']], ['koivula-narrow-priority',['B3','B4']],
      ['koivula-roadworks-controller',['A11','C1','C32-30','C32-50']],
      ['peltotie-fatigue',['G19','E2']], ['metsatie-night-meeting',['C32-60']], ['koivula-rural-right',['C32-80']],
      ['rantavayla-koivula',['C32-100']],
      ['rantavayla-kesa-120',['C32-120']], ['koivula-railway-train',['A26','A29.1']],
    ]) {
      await picker.selectOption(scenario)
      if (scenario === 'koivula-railway-train' || scenario === 'koivula-roadworks-controller') await page.locator('#primary').click()
      await page.waitForFunction(urls => urls.every(url => window.signUploads.has(url)),
        signs.map(id => pictures[id]),{timeout:10000}).catch(async error => {
          const missing = await page.evaluate(entries => entries.filter(([,url]) => !window.signUploads.has(url)).map(([id]) => id),signs.map(id => [id,pictures[id]]))
          throw Error(scenario + ' missing sign textures ' + missing.join(', '),{cause:error})
        })
      signs.forEach(id => seen.add(id))
      if (scenario === 'koivula-roadworks-controller') await page.reload()
    }
    await context.setOffline(true)
    const offline = await page.evaluate(async urls => {
      for (const [url, type] of urls) {
        const response = await fetch(url)
        if (!response.ok || response.headers.get('Content-Type')?.split(';')[0] !== type) return false
      }
      return true
    }, [[pictures.E24,'image/svg+xml'],[pictures.C48,'image/svg+xml'],[pictures.E29,'image/svg+xml'],[pictures.G42,'image/svg+xml'],[pictures.A27,'image/webp'],[pictures['H17.2'],'image/svg+xml'],[pictures.H27,'image/webp'],[pictures.F3,'image/webp'],[pictures['F57.2'],'image/webp'],[pictures.I1,'image/webp'],[pictures.I19,'image/webp']])
    if (!offline || errors.length) throw Error('Offline sign or browser errors: '+errors.join(', '))
    return {decoded:all.length,webgl:[...seen],offline}
  } finally {await context.close()}
}
