async root => {
  const context = await root.context().browser().newContext({acceptDownloads:true,viewport:{width:390,height:844}})
  try {
    const page = await context.newPage()
    const form = page.locator('#editor-form')
    const field = name => form.locator('[name="'+name+'"]')
    const button = name => page.getByRole('button',{name,exact:true})
    const completed = []
    for (const [template,label] of [['meeting','Jalankulkija havaittu'],['moose','Hirvi lähti liikkeelle'],
      ['deer','Peura lähti liikkeelle'],['reindeer','Poro lähti liikkeelle']]) {
      await page.goto(root.url())
      await button('Skenaarioeditori').click()
      await field('template').selectOption('night-road-'+template)
      const meeting = template==='meeting'
      const settings = meeting
        ? {oncomingDistanceM:'65',oncomingKmh:'36',walkerDistanceM:'50',walkerSpeed:'1.5'}
        : {animalDistanceM:'55',animalSpeed:'2.4',triggerDistanceM:'18'}
      if (await field(meeting ? 'animalSpeed' : 'oncomingDistanceM').isVisible()) throw Error('Wrong actor fields')
      const position = field(meeting ? 'walkerDistanceM' : 'animalDistanceM')
      await position.fill('500')
      if (await form.evaluate(node=>node.checkValidity())) throw Error('Accepted placement beyond the exercise')
      const title = 'Oma Metsätie · '+template
      await field('title').fill(title)
      for (const [name,value] of Object.entries(settings)) await field(name).fill(value)
      const download = page.waitForEvent('download')
      await button('Tallenna JSON-tiedosto').click()
      const file = await download
      await page.reload()
      await button('Skenaarioeditori').click()
      await page.locator('#editor-upload').setInputFiles(await file.path())
      await page.locator('#editor-status').filter({hasText:'Avattu · '+title}).waitFor()
      if (await field('template').inputValue()!=='night-road-'+template) throw Error('Imported wrong night encounter')
      for (const [name,value] of Object.entries(settings)) {
        if (await field(name).inputValue()!==value) throw Error('Imported value changed: '+name)
      }
      await button('Testaa ajoa').click()
      await page.locator('#title').filter({hasText:title}).waitFor()
      await button('Aloita harjoitus').click()
      await page.locator('#stage').filter({hasText:'Harjoitus käynnissä'}).waitFor()
      await page.keyboard.down('ArrowUp')
      if (meeting) await page.keyboard.press('f')
      await button('Katso uusinta').waitFor()
      await page.keyboard.up('ArrowUp')
      await button('Katso uusinta').click()
      const observations = page.locator('#observations')
      const tick = await observations.locator('option').filter({hasText:label}).getAttribute('value')
      const marker=meeting ? 'spotted' : 'moved'
      await page.locator('#junction-guide button[data-moment="'+marker+'"]').click()
      if(await page.locator('#timeline').inputValue()!==tick) throw Error('Edited encounter guide lost the event')
      const reading=await page.locator('#shared-reading').textContent()
      if(!reading.includes(meeting?'Vastaantuleva auto':label.split(' ')[0])) throw Error('Wrong edited actor')
      await observations.selectOption(tick)
      if (Number(tick)<=0 || await page.locator('#timeline').inputValue()!==tick) throw Error('Replay lost the encounter')
      await button('Palaa palautteeseen').click()
      await button('Muokkaa skenaariota').click()
      if (await field('title').inputValue()!==title) throw Error('Lost the draft on return')
      completed.push({template,tick})
    }
    return completed
  } finally {await context.close()}
}
