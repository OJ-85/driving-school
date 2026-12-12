import assert from 'node:assert/strict'

export default async function kamppiPlanner(page,base) {
  page.setDefaultTimeout(15000)
  await page.goto(base)
  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'))
  const loaded=()=>page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/\/kamppi-v1-[^/]+\.js$/.test(r.name)))
  assert.equal(await loaded(),false)
  await page.evaluate(()=>{
    const speech=new EventTarget()
    speech.getVoices=()=>[{localService:true,lang:'fi-FI'},{localService:true,lang:'sv-SE'},{localService:false,lang:'en-US'}]
    speech.speak=msg=>{window.preview={text:msg.text,lang:msg.lang,volume:msg.volume}}
    speech.cancel=()=>{window.preview=null}
    Object.defineProperty(window,'speechSynthesis',{value:speech,configurable:true})
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text}},configurable:true})
  })
  const open=page.locator('#open-kamppi-map'),planner=page.locator('#kamppi-planner summary')
  const from=page.locator('#kamppi-from'),to=page.locator('#kamppi-to'),info=page.locator('#kamppi-info')
  const route=page.locator('#kamppi-drawing [data-route]'),directions=page.locator('#kamppi-directions li')
  const listen=page.locator('#kamppi-listen'),swap=page.locator('#kamppi-swap')
  if (!await page.locator('#tools-menu').evaluate(el=>el.open)) await page.locator('#tools-summary').click()
  await open.click()
  await info.filter({hasText:'Mannerheimintie'}).waitFor()
  assert.equal(await loaded(),true)
  await page.locator('#kamppi-street').selectOption('Bulevardi')
  await planner.click()
  await info.filter({hasText:'Reitin pituus · 751 m'}).waitFor()
  assert.equal(await from.locator('option').count(),79)
  assert.equal(await route.count(),1)
  assert.deepEqual(await directions.allTextContents(),['Lähde liikkeelle · Mannerheimintie · 159 m',
    'Kaista 2 vasemmalta. Jatka suoraan · Mannerheimintie · 53 m',
    'Kaista 3 tai 4 vasemmalta. Jatka suoraan · Mannerheimintie · 147 m',
    'Kaista 3 vasemmalta. Käänny oikealle · Simonkatu · 250 m','Käänny vasemmalle · Annankatu · 142 m'])
  const lanes=page.locator('.kamppi-lanes')
  assert.deepEqual(await lanes.evaluateAll(rows=>rows.map(row=>Array.from(row.querySelectorAll('svg'),
    svg=>svg.hasAttribute('data-selected')))),[[false,true],[false,false,true,true],[false,false,true]])
  assert.equal(await lanes.first().locator('svg[data-selected] path').count(),2)
  assert.deepEqual(await page.locator('#kamppi-drawing text').allTextContents(),['A','B'])
  await listen.click()
  assert.ok(await page.evaluate(()=>window.preview.lang==='fi-FI' && window.preview.volume===0.65 &&
    window.preview.text.includes('Kaista 3 vasemmalta. Käänny oikealle · Simonkatu')))
  await swap.click()
  assert.equal(await page.evaluate(()=>window.preview),null)
  assert.match(await info.innerText(),/ei ole ajoreittiä/)
  assert.equal(await route.count(),0)
  assert.equal(await directions.count(),0)
  assert.equal(await listen.isVisible(),false)
  await from.selectOption(await to.inputValue())
  assert.match(await info.innerText(),/Valitse eri lähtöpaikka/)
  await to.selectOption('Annankatu / Eerikinkatu')
  await listen.click()
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>window.preview===null)
  for (const language of ['sv','en']) {
    await page.locator('#open-settings').click()
    await page.locator('#settings-language').selectOption(language)
    await page.keyboard.press('Escape')
    await open.click()
    assert.equal(await route.count(),1)
    if (language==='sv') {
      assert.equal(await directions.nth(3).textContent(),'Körfält 3 från vänster. Sväng höger in på Simonsgatan · 250 m')
      await listen.click()
      assert.equal(await page.evaluate(()=>window.preview.lang),'sv-SE')
      await page.keyboard.press('Escape')
    }
  }
  await page.setViewportSize({width:360,height:720})
  assert.equal(await listen.isVisible(),false)
  assert.ok(await page.locator('#kamppi-map').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await from.selectOption('Kaivokatu / Keskuskatu')
  await to.selectOption('Asema-aukio / Postikatu')
  assert.equal(await directions.nth(1).textContent(),'Lane 2 from the left. Keep right onto Asema-aukio · 90 m')
  await from.selectOption('Albertinkatu · eteläreuna')
  await to.selectOption('Annankatu / Eerikinkatu')
  assert.equal(await directions.nth(1).innerText(),'At the roundabout take exit 2 onto Malminrinne · 116 m')
  assert.equal(await directions.nth(2).innerText(),'At the roundabout take exit 1 onto Malminkatu · 78 m')
  assert.ok(await page.locator('#kamppi-map').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  assert.equal(await page.locator('#kamppi-map a').first().getAttribute('href'),'https://www.openstreetmap.org/copyright')
  await planner.click()
  await info.filter({hasText:'Tram in the traffic lane'}).waitFor()
  assert.equal(await route.count(),0)
  assert.equal(await page.locator('#kamppi-street').inputValue(),'Bulevardi')
  return {places:79,metres:751,roundaboutExits:[2,1]}
}
