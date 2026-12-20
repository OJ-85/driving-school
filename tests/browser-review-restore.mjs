import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// The schedule and the last change live in separate stores. Exercise the
// actual file controls, including exporting the result after each reload.
export default async function reviewRestore(page,base) {
  const field=id=>page.locator('#'+id)
  const reviews='theory-reviews', changes='theory-review-changes', passed='passed-tasks'
  const scheduled=(id,step,dueDay)=>({key:id,value:{id,step,dueDay}})
  const stamp=(key,value)=>({key,value})
  const mark=id=>({key:'teoria/'+id,value:true})
  const local={
    [reviews]:[scheduled('sumu',1,20100),scheduled('turvavali',2,20200)],
    [changes]:[stamp('sumu',100),stamp('turvavali',300),stamp('riski-koulu',300)],
    [passed]:[mark('riski-koulu'),mark('turvavali')],
  }
  const transfer={
    [reviews]:[scheduled('turvavali',0,20000),scheduled('riski-koulu',0,20001),scheduled('riski-risteys',0,20002)],
    [changes]:[stamp('sumu',200),stamp('turvavali',200),stamp('riski-koulu',200),stamp('riski-risteys',200)],
    [passed]:[mark('sumu')],
  }
  async function restore(progress,valid=true) {
    const file={format:'ajovuoro',version:1,progress}
    const chooser=page.waitForEvent('filechooser')
    await field('import-data').click()
    const reload=valid && page.waitForEvent('domcontentloaded')
    await (await chooser).setFiles({name:'ajovuoro.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))})
    if(reload) await reload
    await field('data-status').filter({hasText:valid?'Tiedot tuotiin':'Tiedostoa ei voitu tuoda'}).waitFor()
  }
  async function download() {
    const pending=page.waitForEvent('download')
    await field('export-data').click()
    const file=await pending
    return JSON.parse(await readFile(await file.path(),'utf8')).progress
  }
  await page.addInitScript(()=>{Math.random=()=>.999999})
  await page.clock.setFixedTime(new Date('2026-04-08T10:00:00Z'))
  await page.goto(base)
  await field('open-settings').click()
  await page.locator('#data-panel summary').click()
  for (const [locale,phrase] of [['sv','senaste repetitionsschemat'],['en','latest review schedule'],['fi','uusimman kertausaikataulun']]) {
    await field('settings-language').selectOption(locale)
    assert.ok((await field('data-sharing').textContent()).includes(phrase))
  }
  await restore(local)
  await restore(transfer)
  const merged=await download()
  assert.deepEqual(merged[reviews],[scheduled('riski-risteys',0,20002),scheduled('turvavali',2,20200)],
    'Unexpected queue after restore: '+JSON.stringify(merged[reviews]))
  assert.deepEqual(merged[changes],[stamp('riski-koulu',300),stamp('riski-risteys',200),stamp('sumu',200),stamp('turvavali',300)])
  assert.deepEqual(merged[passed],[mark('riski-koulu'),mark('sumu'),mark('turvavali')])
  await restore(local)
  assert.deepEqual(await download(),merged,'Reimporting the first file changed the merged schedule')
  await restore({[reviews]:[scheduled('turvavali',0,20202)]})
  assert.deepEqual(await download(),merged,'An undated backup replaced a dated answer')
  await restore({[reviews]:[scheduled('sumu',4,20202)],[changes]:[stamp('sumu',400)],[passed]:[mark('invalid')]},false)
  assert.deepEqual(await download(),merged,'An invalid interval caused a partial import')
  // Fail after the pass and timestamp writes. All three stores must roll back.
  await page.evaluate(()=>{
    const put=IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put=function(...args) {
      const request=put.apply(this,args)
      if(this.name==='theory-reviews') {
        IDBObjectStore.prototype.put=put
        this.transaction.abort()
      }
      return request
    }
  })
  await restore({[reviews]:[scheduled('sumu',0,20202)],[changes]:[stamp('sumu',400)],[passed]:[mark('rollback')]},false)
  assert.deepEqual(await download(),merged,'A storage failure left a partial import')

  // Complete the restored final interval through the learner UI. Reopening
  // the old backup must not bring the question back.
  await page.locator('#settings form[method="dialog"] button').click()
  await field('solo-mode').click()
  if (!await field('tools-menu').evaluate(menu=>menu.open)) await field('tools-summary').click()
  await field('open-theory').click()
  await field('theory-question').filter({hasText:'Miten valitset etäisyyden'}).waitFor()
  await page.locator('#theory-answers input[value="0"]').check()
  await field('theory-submit').click()
  await field('theory-schedule').filter({hasText:'Välikertaus suoritettu'}).waitFor()
  await field('theory-leave').click()
  await field('open-settings').click()
  if (!await field('data-panel').evaluate(panel=>panel.open)) await page.locator('#data-panel summary').click()
  await restore(merged)
  const finished=await download()
  assert.deepEqual(finished[reviews],[scheduled('riski-risteys',0,20002)])
  assert.deepEqual(finished[passed],merged[passed])
  assert.ok(finished[changes].find(row=>row.key==='turvavali').value>300)
  return {newerSchedule:true,completedOnBothDevices:true,legacy:true,atomic:true,finalInterval:true}
}
