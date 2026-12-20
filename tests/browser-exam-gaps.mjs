import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export default async function examGaps(page,base) {
  const by=id=>page.locator('#'+id)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const close=id=>page.locator('#'+id+' form[method="dialog"] button').first().click()
  const areas=['Ajoneuvon käsittely','Muiden huomioiminen','Liikennetilanteiden ennakointi ja hallinta','Oman toiminnan hallinta']
  const pass=n=>({id:'pass-'+n,endedAt:1700000000000+n*60000,ticks:54000,reason:null,
    scores:areas.map(area=>({area,grade:4})),answers:Object.fromEntries(areas.map(area=>[area,4]))})
  async function add(...rows) {
    await page.evaluate(async rows=>{
      const db=await new Promise((ok,fail)=>{
        const req=indexedDB.open('ajovuoro')
        req.onsuccess=()=>ok(req.result)
        req.onerror=()=>fail(req.error)
      })
      const tx=db.transaction('exam-attempts','readwrite')
      for(const row of rows) tx.objectStore('exam-attempts').put(row)
      await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)})
      db.close()
    },rows)
  }
  async function open(warning,count) {
    await by('open-history').click()
    await by('exam-history-content').waitFor({timeout:5000}).catch(()=>{throw Error(errors.join(' / ') || 'No test history')})
    const status=await by('exam-history-status').textContent()
    assert.ok(status.includes(warning),status)
    assert.equal(await by('history-exam').locator('option').count(),count)
    assert.deepEqual(errors,[])
  }
  await page.goto(base)
  await by('guided-mode').click()
  await by('primary').click()
  await page.locator('[data-cabin="finish"]').click()
  await by('feedback-title').waitFor()
  await by('history-save-status').waitFor({state:'hidden'})
  const wrong=pass(3)
  wrong.scores[0].grade=1
  await add(pass(1),pass(2),wrong,pass(4),{...pass(0),scores:[]})
  await page.reload()
  for(const [language,warning] of [['fi','Osaa koeajoista'],['sv','Vissa körprov'],['en','Some driving tests']]) {
    await by('open-settings').click()
    await by('settings-language').selectOption(language)
    await close('settings')
    await open(warning,3)
    assert.equal(await by('history-exam').inputValue(),'pass-4')
    assert.ok(await by('exam-streak').isHidden())
    await by('history-exam').selectOption('pass-1')
    assert.ok(await by('history-exam-detail').isVisible())
    await close('history')
  }

  // Three intact, newer results establish readiness even if older data is damaged.
  await add(pass(5),pass(6))
  await open('Some driving tests',5)
  assert.ok(await by('exam-streak').isVisible())
  assert.match(await by('exam-readiness').textContent(),/3\/3 .*Target reached/)
  await close('history')
  await add({...pass(7),endedAt:9e15})
  await page.reload()
  await open('Some driving tests',5)
  assert.ok(await by('exam-streak').isHidden())
  assert.match(await by('exam-readiness').textContent(),/cannot be verified/)
  await page.locator('#share-progress summary').click()
  await by('share-exam').check()
  await by('create-share').click()
  await by('share-status').filter({hasText:'driving test history is incomplete'}).waitFor({timeout:5000})
  assert.equal(await page.evaluate(()=>document.activeElement.id),'share-exam')
  assert.ok(await by('share-result').isHidden())
  await by('share-exam').uncheck()
  await by('create-share').click()
  await by('share-result').waitFor()
  const hash=new URL(await by('share-url').inputValue()).hash.slice(1)
  assert.ok(!('exam' in JSON.parse(Buffer.from(hash,'base64url').toString('utf8'))))
  await close('history')
  await by('open-settings').click()
  if(!await by('data-panel').evaluate(panel=>panel.open)) await page.locator('#data-panel summary').click()
  const download=page.waitForEvent('download')
  await by('export-data').click()
  const saved=JSON.parse(await readFile(await (await download).path(),'utf8')).progress['exam-attempts']
  assert.equal(saved.length,8)
  assert.equal(saved.find(row=>row.key==='pass-7').value.endedAt,9e15)
  assert.deepEqual(saved.find(row=>row.key==='pass-3').value,wrong)
  assert.deepEqual(errors,[])
  return {languages:3,readable:5,exported:saved.length}
}
