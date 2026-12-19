import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { theoryBank, localizedTheoryQuestion, theoryCitation, theoryExplanation } from '../src/content/theory.ts'
import { theoryExamText } from '../src/content/theory-exam-text.ts'
import { questionReviewDates } from '../src/content/law-reviews.ts'
import register from '../src/content/finlex-reviews.json' with {type:'json'}

const path = 'output/teoriatarkastus.html'
const html = await readFile(path,'utf8')
const data = JSON.parse(html.match(/<script id="bank" type="application\/json">([^<]+)<\/script>/)[1])
assert.equal(data.questions.length,850)
assert.deepEqual(data.questions.map(q=>q.id), theoryBank.map(q=>q.id))
assert.deepEqual(Object.keys(data.references).sort(),[...questionReviewDates.keys()].sort())
const files = new Set()
for (const [i,q] of data.questions.entries()) {
  const base = theoryBank[i]
  assert.equal(q.correct,base.correct)
  assert.deepEqual(q.versions.map(v=>v.language),['fi','sv','en'])
  for (const v of q.versions) {
    const {question,language} = localizedTheoryQuestion(base,v.language)
    assert.equal(language,v.language)
    assert.equal(v.prompt,question.prompt)
    assert.equal(v.explanation,theoryExplanation(question,language))
    assert.deepEqual(v.choices,q.kind === 'picture' ? theoryExamText[language].yesNo : question.choices)
    assert.deepEqual(v.source,theoryCitation(question,language))
    if (q.kind === 'risk') {
      assert.equal(q.clip,question.scene.clip)
      assert.equal(v.detail,question.scene.description)
    } else if (q.kind === 'picture') {
      assert.equal(v.images.length,question.comparison ? 2 : 1)
      assert.equal(v.images[0].description,question.scene.description)
      if (question.comparison) assert.equal(v.images[1].description,question.comparison.reference.description)
      for (const image of v.images) files.add(image.name)
    } else assert.equal(v.detail,question.driveGoal)
  }
}
for (const file of files) {
  const source = await readFile('src/art/theory/'+file,'base64')
  assert.ok(data.images[file] === 'data:image/webp;base64,'+source,file)
}
const browser = await chromium.launch({channel:process.argv.includes('--edge') ? 'msedge' : 'chrome'})
try {
  const page = await browser.newPage({offline:true,viewport:{width:1380,height:940}})
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{ if (/^https?:/.test(req.url())) errors.push(req.url()) })
  page.setDefaultTimeout(10000)
  await page.goto(pathToFileURL(path).href)
  const field = id => page.locator('#'+id)
  const text = id => field(id).innerText()
  assert.equal(await text('position'),'1 / 850')
  assert.equal(await page.locator('article li.correct').count(),3)
  assert.equal(await page.locator('article[lang=en] h3').innerText(),data.questions[0].versions[2].prompt)
  await page.screenshot({path:'output/teoriatarkastus.png',fullPage:true})
  const source = field('source')
  await source.selectOption('missing')
  assert.equal(await text('position'),'0 / 0')
  assert.ok(await field('empty').isVisible())
  assert.ok(await field('review').isHidden())
  await source.selectOption('dated')
  assert.equal(await text('position'),'1 / '+theoryBank.length)
  assert.ok(await field('review').isVisible())
  assert.ok(data.references['tyomaa-tyontekija'].includes('Tieliikennelaki · 4 §'))
  assert.ok(data.references['kuva-koivula-detour-koskela-228'].includes('Tieliikennelaki · F2'))
  assert.ok(data.references['kuva-koivula-railway-clear-642'].includes('Tieliikennelaki · A29.1'))
  for (const [act,law,key] of [[register,'Tieliikennelaki','5'],[register,'Tieliikennelaki','liite2-1'],
                               [register,'Tieliikennelaki','4'],[register,'Tieliikennelaki','F2'],
                               [register,'Tieliikennelaki','A11'],[register,'Tieliikennelaki','C1'],
                               [register,'Tieliikennelaki','A26'],[register,'Tieliikennelaki','A29.1'],
                               [register,'Tieliikennelaki','B1'],[register,'Tieliikennelaki','B4'],
                               [register,'Tieliikennelaki','C38'],[register,'Tieliikennelaki','H19'],
                               [register,'Tieliikennelaki','K1'],[register,'Tieliikennelaki','K2'],
                               [register,'Tieliikennelaki','L2'],[register,'Tieliikennelaki','E30'],
                               [register,'Tieliikennelaki','K3'],[register,'Tieliikennelaki','32'],
                               [register,'Tieliikennelaki','59'],[register,'Tieliikennelaki','60'],
                               [register,'Tieliikennelaki','18'],[register,'Tieliikennelaki','98'],
                               [register,'Tieliikennelaki','52'],[register,'Tieliikennelaki','M1'],
                               [register.vehiclesAct,'Ajoneuvolaki','12']]) {
    const ids = act.reviews.flatMap(row=>Object.entries(row.questions??{}).filter(([,refs])=>refs.includes(key)).map(([id])=>id))
    const label = law+' · '+key+(/^\d+$/.test(key) ? ' §' : '')
    await source.selectOption(label)
    assert.equal(await text('position'),'1 / '+ids.length)
    assert.ok((await text('references')).includes(label))
    assert.deepEqual(data.questions.filter(q=>data.references[q.id]?.includes(label)).map(q=>q.id).sort(),ids.sort())
  }
  await field('search').fill('sumu')
  assert.ok(await field('empty').isVisible())
  await field('clear').click()
  assert.equal(await source.inputValue(),'')
  for (const [kind,count] of [['text',300],['picture',500],['risk',50]]) {
    await field('kind').selectOption(kind)
    assert.equal(await text('position'),'1 / '+count)
  }
  assert.match(await text('scenario'),/Riskiklipit/)
  await field('clear').click()
  await field('search').fill('impossible-xyz-999')
  assert.ok(await field('empty').isVisible())
  await field('search').fill('the fog is thickening')
  assert.equal(await text('question'),'sumu')
  const pair = theoryBank.find(q=>q.comparison)
  await field('search').fill(pair.id)
  assert.equal(await text('question'),pair.id)
  const pictures = page.locator('article img')
  assert.equal(await pictures.count(),6)
  await pictures.evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
  await pictures.first().click()
  assert.ok(await page.locator('dialog').isVisible())
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:360,height:800})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
  await field('clear').click()
  await field('filter').selectOption('open')
  await field('decision').selectOption('fix')
  const note = '<img src=x> Tarkista åäö & "käännös"'
  await field('notes').fill(note)
  assert.match(await text('position'),/849 osumaa/)
  await field('next').click()
  assert.equal(await text('question'),'sumu')
  await field('decision').selectOption('ok')
  assert.equal(await text('progress'),'Avoimia 848 · Korjattavia 1 · Hyväksyttyjä 1')
  const download = page.waitForEvent('download')
  await field('save').click()
  const snapshot = JSON.parse(await readFile(await (await download).path(),'utf8'))
  assert.deepEqual(snapshot,{version:data.version,entries:[
    {id:'turvavali',state:'fix',text:note},{id:'sumu',state:'ok',text:''},
  ]})
  const load = value => field('load').setInputFiles({
    name:'review.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value)),
  })
  await page.reload()
  await load(snapshot)
  await page.getByText('Tuotu 2 merkintää.',{exact:false}).waitFor()
  await field('filter').selectOption('fix')
  assert.equal(await field('notes').inputValue(),note)
  assert.equal(await text('position'),'1 / 1')
  for (const invalid of [{...snapshot,version:'old'},{id:'missing'},{state:'other'},{text:42},'duplicate']) {
    const first = snapshot.entries[0]
    await field('notes').fill('Säilytä '+JSON.stringify(invalid))
    const entries = invalid === 'duplicate' ? [first,first] : [{...first,...invalid}]
    await load(invalid.version ? invalid : {...snapshot,entries})
    await page.locator('#message.error').waitFor()
    assert.equal(await field('notes').inputValue(),'Säilytä '+JSON.stringify(invalid))
    assert.equal(await text('progress'),'Avoimia 848 · Korjattavia 1 · Hyväksyttyjä 1')
  }
  const response = page.waitForEvent('dialog')
  await load(snapshot)
  await (await response).dismiss()
  assert.equal(await field('notes').inputValue(),'Säilytä "duplicate"')
  const replace = page.waitForEvent('dialog')
  await load(snapshot)
  await (await replace).accept()
  await page.getByText('Tuotu 2 merkintää.',{exact:false}).waitFor()
  assert.equal(await field('notes').inputValue(),note)
  assert.deepEqual(errors,[])
  console.log('Offline instructor review passed ·',browser.version(),data.questions.length,'questions,',files.size,'pictures')
} finally {
  await browser.close()
}
