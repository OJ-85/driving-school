import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Simulate an older browser profile that accepted an incomplete assessment.
export default async function partialHistory(page,base) {
  const field=id=>page.locator('#'+id)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const close=id=>page.locator('#'+id+' form[method="dialog"] button').first().click()
  async function download() {
    await field('open-settings').click()
    if(!await field('data-panel').evaluate(panel=>panel.open)) await page.locator('#data-panel summary').click()
    const pending=page.waitForEvent('download')
    await field('export-data').click()
    const result=JSON.parse(await readFile(await (await pending).path(),'utf8'))
    await close('settings')
    return result
  }
  await page.goto(base)
  await field('guided-mode').click()
  await field('lesson').selectOption('1')
  await field('primary').click()
  await page.locator('[data-cabin="finish"]').click()
  await field('history-save-status').waitFor({state:'hidden'})
  await field('feedback-title').waitFor()
  const original=await download()
  const originalId=original.progress['drive-reports'][0].key
  const damagedId='b'.repeat(32)
  const backup=structuredClone(original)
  const copy=backup.progress['drive-reports'][0]
  copy.key=copy.value.id=damagedId
  copy.value.endedAt--
  backup.progress['drive-replays'][0].key=damagedId
  await page.evaluate(({report,recording})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('ajovuoro')
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result, transaction=db.transaction(['drive-reports','drive-replays'],'readwrite')
      delete report.assessment
      transaction.objectStore('drive-reports').add(report)
      recording.value.runs[0].input.look=42
      transaction.objectStore('drive-replays').put(recording.value,recording.key)
      transaction.onabort=()=>{db.close();reject(transaction.error)}
      transaction.oncomplete=()=>{db.close();resolve()}
    }
  }),{report:copy.value,recording:original.progress['drive-replays'][0]})
  await page.reload()
  for (const [locale,warning] of [['fi','Osaa ajopalautteista'],['sv','Vissa körbedömningar'],['en','Some drive reports']]) {
    await field('open-settings').click()
    await field('settings-language').selectOption(locale)
    await close('settings')
    await field('open-history').click()
    await field('history-status').filter({hasText:warning}).waitFor({timeout:5000}).catch(async()=>{
      throw new Error([await field('history-status').textContent(),...errors].join(' / '))
    })
    assert.equal(await page.locator('#history-drive option').count(),1)
    assert.equal(await field('history-drive').inputValue(),originalId)
    assert.equal(await page.locator('#saved-grades dt').count(),4)
    await field('history-replay').click()
    await field('history-backup').waitFor({timeout:5000})
    assert.equal(await page.locator('#saved-grades dt').count(),4)
    await close('history')
  }
  const untouched=(await download()).progress['drive-reports']
  assert.equal(untouched.length,2)
  assert.equal(untouched.find(row=>row.key===damagedId).value.assessment,undefined)
  await field('open-settings').click()
  await field('settings-language').selectOption('fi')
  if(!await field('data-panel').evaluate(panel=>panel.open)) await page.locator('#data-panel summary').click()
  const pending=page.waitForEvent('filechooser')
  await field('import-data').click()
  const reload=page.waitForEvent('domcontentloaded')
  await (await pending).setFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))})
  await reload
  await field('data-status').filter({hasText:'Tiedot tuotiin'}).waitFor()
  await close('settings')
  await field('open-history').click()
  await field('history-status').filter({hasText:'Suorituksia tässä selaimessa · 2'}).waitFor()
  await field('history-drive').selectOption(damagedId)
  await field('history-replay').click()
  await field('replay-tools').waitFor()
  return {readable:1,untouched:true,languages:3,repaired:true,invalidPlaybackBlocked:true}
}
