import assert from 'node:assert/strict'
import { replayBrowser, reopenProgress } from './replay-browser.mjs'

export default async function progressLayout(page,base) {
  const {by,click,ready,language,reload,text}=await replayBrowser(page)
  const dialog=by('history'), picker=by('history-drive')
  const samples=page.locator('#history-trends .history-sample')
  await page.goto(base)
  await ready()
  // Fill the complete grade row with real saved drives, including two distinct speeds.
  await by('exercise').selectOption('course-braking-ice')
  for (const speed of ['50','30','30','30','30']) {
    if (await by('entry-speed').inputValue()!==speed) await by('entry-speed').selectOption(speed)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{
      window.advance()
      for (const code of ['ArrowUp','KeyD']) window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
      for (let i=0;i<180 && document.getElementById('review').hidden;i++) window.advance(8)
      for (const code of ['ArrowUp','KeyD']) window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
    })
    await by('review').waitFor()
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  }
  await reload()

  const checkDetail=async id=>{
    await page.locator('#history-drive:focus').waitFor({timeout:3000})
    assert.equal(await picker.inputValue(),id)
    assert.match(await text('history-drive-title'),/50 km\/h/)
    assert.equal(await samples.first().getAttribute('aria-pressed'),'true')
    assert.ok(await dialog.evaluate(node=>{
      const bounds=node.getBoundingClientRect()
      const title=document.getElementById('history-drive-title').getBoundingClientRect()
      return title.top>=bounds.top && title.bottom<=bounds.bottom
    }),'Selected drive title must be visible with the focused picker')
  }
  for (const [locale,name,review] of [['fi','Jarrutusmatka jäällä','Tarkastele tapahtumaa'],
    ['sv','Bromssträcka på is','Granska händelsen'],['en','Braking distance on ice','Review event']]){
    await language(locale)
    await click('open-history')
    await by('history-practice').waitFor()
    await reopenProgress(page)
    await by('history-content').waitFor({timeout:5000})
    assert.equal(await picker.locator('option').count(),5)
    await by('saved-grades').locator('dt').first().waitFor()
    assert.equal(await samples.count(),5)
    assert.ok((await text('history-drive-title')).includes(name))
    for (const width of [1280,320]){
      await page.setViewportSize({width,height:640})
      const layout=await dialog.evaluate(node=>{
        const grades=[...node.querySelectorAll('.history-sample')].map(button=>button.getBoundingClientRect())
        const table=node.querySelector('#history-trends').getBoundingClientRect()
        const bounds=node.getBoundingClientRect()
        return {overflow:node.scrollWidth-node.clientWidth,lines:new Set(grades.map(rect=>rect.top)).size,
          inside:table.left>bounds.left && table.right<bounds.right}
      })
      assert.deepEqual(layout,{overflow:0,lines:1,inside:true},locale+' at '+width)
      const table=by('history-trends')
      assert.equal(await table.getByRole('columnheader').count(),3)
      assert.equal(await table.getByRole('rowheader').count(),4)
    }
    const selected=await samples.first().getAttribute('data-drive')
    await by('history-practice').focus()
    await page.keyboard.press('Tab')
    assert.equal(await samples.first().evaluate(node=>node===document.activeElement),true)
    await page.keyboard.press('Enter')
    await checkDetail(selected)
    await page.keyboard.press('Tab')
    assert.equal(await by('history-replay').evaluate(node=>node===document.activeElement),true)
    await page.keyboard.press('Enter')
    await by('replay-tools').waitFor()
    assert.ok((await text('title')).includes(name))
    await by('primary').press('Enter')
    await checkDetail(selected)
    // The selected 50 km/h report is not the source of the recommendation.
    const source=await samples.last().getAttribute('data-drive')
    const event=await page.evaluate(id=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('ajovuoro')
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        const db=request.result
        const read=db.transaction('drive-reports').objectStore('drive-reports').get(id)
        read.onsuccess=()=>resolve(read.result.assessment.weakest.worst)
        read.onerror=()=>reject(read.error)
        db.close()
      }
    }),source)
    const evidence=by('history-evidence')
    assert.ok((await evidence.textContent()).startsWith(review+' · '))
    assert.equal(await evidence.locator('span').textContent(),locale==='fi'?event.title:event.titles[locale])
    await evidence.press('Enter')
    await by('replay-tools').waitFor()
    assert.equal(Number(await by('timeline').inputValue()),event.tick)
    await by('primary').press('Enter')
    await page.locator('#history-drive:focus').waitFor({timeout:3000})
    assert.equal(await picker.inputValue(),source)
    assert.match(await text('history-drive-title'),/30 km\/h/)
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
  }
  return {grades:5, languages:['fi','sv','en'], widths:[1280,320], replayReturn:true, practiceEvidence:true}
}
