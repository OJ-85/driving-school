import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium,firefox} from 'playwright'

const browser=await (process.argv.includes('--firefox') ? firefox.launch() :
  chromium.launch({channel:process.platform==='win32'?'msedge':undefined}))
try {
  const page=await browser.newPage({offline:true,viewport:{width:1250,height:840}})
  const errors=[],requests=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',req=>{if(!req.url().startsWith('file:'))requests.push(req.url())})
  await page.goto(pathToFileURL('output/arviointitarkastus.html').href)
  const by=id=>page.locator('#'+id)
  const text=id=>by(id).textContent()
  const data=JSON.parse(await text('cases'))
  const choose=id=>by('case').selectOption(id)
  const tick=()=>by('slider').inputValue()
  const ratings=page.locator('#ratings select')
  const download=async()=>{
    const [file]=await Promise.all([page.waitForEvent('download'),by('save').click()])
    return JSON.parse(await readFile(await file.path(),'utf8'))
  }
  async function restore(data,expected) {
    await by('file').setInputFiles({name:'notes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
    await by('status').filter({hasText:expected}).waitFor()
  }
  assert.equal(await by('case').locator('option').count(),19)
  assert.match(await text('brief'),/Rajoitus 30 km\/h · Suurin nopeus 43,2 km\/h/)
  assert.equal(await ratings.count(),4)
  assert.equal(await text('events'),'')
  assert.equal(await by('ratings').locator('strong').count(),0)
  await by('compare').click()
  assert.equal(await text('events'),'')
  await by('play').click()
  await page.waitForFunction(()=>Number(document.getElementById('slider').value)>2)
  await by('play').click()
  await by('zoom').click()
  assert.equal(await by('zoom').getAttribute('aria-pressed'),'true')
  await by('moments').getByText(/Pienin väli/).click()
  assert.equal(await tick(),'284')
  assert.match(await text('instruments'),/8 cm/)
  for(const field of await ratings.all()) await field.selectOption('Ei näyttöä')
  await by('compare').click()
  assert.equal(await by('ratings').locator('.different').count(),2)
  assert.equal(await page.locator('#ratings select:disabled').count(),4)
  await by('events').getByText(/Nopeusrajoitus ylittyi/).click()
  assert.equal(await tick(),'201')
  await by('events').getByText(/Risteävä auto sivuutettiin läheltä/).click()
  assert.equal(await tick(),'285')
  assert.match(await text('instruments'),/21 cm/)
  await by('events').getByText(/Mitattu väli/).click()
  assert.equal(await tick(),'284')
  await by('comment').fill('Tarkista väli <img src=x>')
  await choose('K01')
  await by('rating-0').selectOption('Hyväksytty')
  await by('compare').click()
  assert.equal(await by('ratings').locator('.different').count(),0)
  await by('differences').click()
  assert.equal(await by('case').inputValue(),'A01')
  await choose('A02')
  await by('rating-0').selectOption('5')
  const saved=await download()
  assert.equal(saved.version,data.version)
  assert.deepEqual(saved.results[0].differences,[data.areas[0],data.areas[2]])
  assert.equal(saved.results[1].game,undefined)
  await page.reload()
  await restore({...saved,version:'other'},'eri aineistoversiolla')
  assert.equal(await text('events'),'')
  const invalid=structuredClone(saved)
  invalid.results.at(-1).values=['6']
  await restore(invalid,'Tarkista arviotiedosto')
  assert.equal(await text('events'),'')
  saved.results[0].game=['5','5','5','5']
  await restore(saved,'Arviot avattu')
  assert.equal(await by('case').inputValue(),'A02')
  assert.equal(await by('rating-0').inputValue(),'5')
  await choose('A01')
  assert.equal(await by('comment').inputValue(),'Tarkista väli <img src=x>')
  assert.equal(await page.locator('img').count(),0)
  assert.equal(await by('ratings').locator('.different').count(),2)
  await page.setViewportSize({width:320,height:560})
  for(const task of [...data.drives,...data.decisions]) {
    await choose(task.id)
    if(await by('compare').isVisible()) {
      const expected=task.scores?.map(row=>row.grade===null?'Ei näyttöä':String(row.grade)) ??
        [task.reason?'Hylätty':'Hyväksytty']
      for(const [i,grade] of expected.entries()) await by('rating-'+i).selectOption(grade)
      await by('compare').click()
      assert.equal(await by('ratings').locator('.different').count(),0)
    }
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),'Overflow on '+task.id)
    if(task.events) {
      for(const row of task.events) {
        const button=by('events').locator('button[data-tick="'+row.tick+'"]').first()
        await button.click()
        assert.equal(await tick(),String(row.tick))
        assert.ok(await by('slider').evaluate(el=>document.activeElement===el && el.getBoundingClientRect().bottom<=innerHeight))
      }
    } else if(task.reason) assert.ok((await text('ratings')).includes(task.reason))
  }
  assert.match(await text('summary'),/19 \/ 19.*1 poikkeava/)
  const completed=await download()
  assert.ok(completed.results.every(row=>row.compared))
  assert.deepEqual(completed.results[0].game,['3','Ei näyttöä','1','Ei näyttöä'])
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('Offline assessment review passed in',browser.browserType().name(),browser.version())
} finally { await browser.close() }
