import assert from 'node:assert/strict'
import {tsImport} from 'tsx/esm/api'
import {replayBrowser} from './replay-browser.mjs'

export default async function retryGradeCheck(page,base) {
  const {retryGrades}=await tsImport('./retry-grades.ts',import.meta.url)
  const {original,report,replay}=await retryGrades()
  const {by,text,ready,click,language,reload}=await replayBrowser(page)
  const area=by('history-trends').locator('tbody tr').nth(2)
  const saved=by('saved-grades').locator('div').nth(2)
  const turn=report.assessment.events[1]
  assert.equal(turn.tick,2137)
  await page.goto(base)
  await ready()
  await page.waitForFunction(()=>!document.getElementById('guided-mode').hasAttribute('aria-busy'),null,{polling:25})
  await page.evaluate(({original,report,replay})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('ajovuoro')
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction(['drive-reports','drive-replays'],'readwrite')
      tx.objectStore('drive-reports').put(original)
      tx.objectStore('drive-reports').put(report)
      tx.objectStore('drive-replays').put(replay,report.id)
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onabort=()=>reject(tx.error)
    }
  }),{original,report,replay})
  await reload()
  for(const [locale,retry,whole] of [['fi','Uusi yritys','Koko ajo'],['sv','Nytt försök','Hela körningen'],['en','Retry','Whole drive']]){
    await page.setViewportSize({width:locale==='en'?800:320,height:680})
    await language(locale)
    await click('open-history')
    const title=locale==='fi'?turn.title:turn.titles[locale]
    await saved.locator('.retry-grade').filter({hasText:title}).waitFor()
    assert.equal(await by('history-drive').inputValue(),report.id)
    assert.deepEqual(await area.locator('button').allTextContents(),['2','3'])
    assert.match(await saved.locator('dt').textContent(),/2\/5/)
    assert.ok((await saved.locator('dd').textContent()).startsWith(whole))
    assert.equal(await saved.locator('.retry-grade').textContent(),retry+' · 3/5 · '+title)
    assert.equal(await by('history-evidence').locator('span').textContent(),title)
    // Both drives missed the check on the turn. The stop was inherited.
    const recurring=by('history-recurring')
    assert.deepEqual(await recurring.locator('h4').allTextContents(),[title])
    assert.equal(await recurring.locator('button').count(),2)
    assert.ok((await recurring.locator('button').first().textContent()).includes(retry))
    assert.ok(await by('history').evaluate(el=>el.scrollWidth<=el.clientWidth))
    await by('history-evidence').press('Enter')
    await by('replay-tools').waitFor()
    assert.equal(await by('timeline').inputValue(),'2137')
    assert.equal(await by('area-grades').locator('.retry-grade').textContent(),retry+' · 3/5 · '+title)
    assert.ok(!(await by('improvement').evaluate(node=>node.hidden)))
    assert.equal(await text('feedback-tip'),locale==='fi'?turn.tip:(await text('improvement')).split(' · ').slice(1).join(' · '))
    await by('primary').press('Enter')
    await by('history-content').waitFor()
    await page.locator('#history-evidence:focus').waitFor({timeout:5000})
    assert.equal(await by('history-drive').inputValue(),report.id)
    if(locale==='en'){
      await by('share-progress').locator('summary').evaluate(node=>node.click())
      await by('share-recommendation').check()
      await click('create-share')
      await by('share-url').waitFor()
      const link=await by('share-url').inputValue()
      const snapshot=JSON.parse(Buffer.from(new URL(link).hash.slice(1),'base64url').toString('utf8'))
      assert.deepEqual(snapshot.grades[2],[2,3])
      assert.equal(snapshot.recommendation.area,2)
      assert.ok((await text('history-practice')).includes(snapshot.recommendation.titles.en))
      assert.equal(snapshot.recent[0].faults,1)
      assert.deepEqual(snapshot.observations.map(row=>row.title),[turn.title])
      const teacher=await page.context().browser().newPage({viewport:{width:320,height:680}})
      try {
        await teacher.goto(link)
        const row=teacher.locator('#report-grades tr').nth(2)
        await row.waitFor()
        assert.deepEqual(await row.locator('td').allTextContents(),['2 · 3','2.5'])
        assert.equal(await teacher.locator('#report-practice span').textContent(),snapshot.recommendation.titles.en)
        assert.ok((await teacher.locator('#report-observations li').textContent()).includes(title))
      } finally { await teacher.close() }
    }
    // Repeated Escape from this native selector used to hang Windows WebKit.
    await by('history-drive').focus()
    await page.keyboard.press('Escape')
    await by('history').waitFor({state:'hidden'})
  }
  // A deferred cancel from the old visit must not dismiss a newly opened report.
  await click('open-history')
  await by('history-content').waitFor()
  await by('history-drive').focus()
  await by('history').evaluate(dialog=>{
    dialog.requestClose()
    dialog.close()
    document.getElementById('open-history').click()
  })
  await by('history-content').waitFor({timeout:5000})
  assert.equal(await by('history-drive').inputValue(),report.id)
  await page.keyboard.press('Escape')
  await by('history').waitFor({state:'hidden'})
  return {languages:3,wholeDrive:2,retry:3,average:2.5,practiceTick:turn.tick,selectorEscape:true,reopened:true}
}
