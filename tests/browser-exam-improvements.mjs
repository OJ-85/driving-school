import assert from 'node:assert/strict'
import {accessibilityChecks} from './accessibility.mjs'

// Miss cabin checks, then drive through the first speed limit into the crossing.
// The report has three different areas of improvement across two stages.
export default async function examImprovements(page,base) {
  page.setDefaultTimeout(12000)
  const by=id=>page.locator('#'+id)
  const language=async locale=>{
    await by('open-settings').click()
    await by('settings-language').selectOption(locale)
    await page.locator('#settings form[method=dialog] button').click()
  }
  await page.addInitScript(()=>{
    const draw=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=values=>values instanceof Uint32Array && values.length===1 ? values.fill(0) : draw(values)
  })
  await page.goto(base+'?seed=fixed')
  await by('exam-mode').click()
  await by('primary').click()
  for (const action of ['inspect-component','approve-component','finish'])
    await page.locator('[data-cabin="'+action+'"]').click()
  await by('primary').click()
  await page.keyboard.down('ArrowUp')
  const form=by('self-assessment')
  try { await form.waitFor() } finally { await page.keyboard.up('ArrowUp') }
  assert.ok(await by('exam-evidence').isHidden())
  for(const select of await form.locator('select').all()) await select.selectOption('unsure')
  await form.locator('button').click()
  await by('exam-evidence-replay-1').waitFor()
  // The keyboard may be pressed several frames after a stage starts.
  // Compare every shortcut with the actual recorded event, not a headless driver's timing.
  const stages=await page.evaluate(async ()=>{
    const db=await new Promise((ok,fail)=>{
      const open=indexedDB.open('ajovuoro')
      open.onsuccess=()=>ok(open.result)
      open.onerror=()=>fail(open.error)
    })
    const read=db.transaction('exam-replays').objectStore('exam-replays').getAll()
    return new Promise((ok,fail)=>{
      read.onsuccess=()=>{db.close();ok(read.result.find(Array.isArray))}
      read.onerror=()=>fail(read.error)
    })
  })
  assert.equal(stages.length,2)
  // A language change rebuilds the report twice, the second time after its texts have loaded. On a slow
  // machine that can replace the button between its focus and the key press, so press the new one then.
  const openPractice=async (button,id)=>{
    for(let attempt=1;;attempt++){
      await by(button).press('Enter')
      try {
        await page.waitForFunction(id=>document.getElementById('exercise').value===id,id,{timeout:3000})
        return
      } catch(error) { if(attempt===3 || await by(button).isHidden()) throw error }
    }
  }
  const review=new Set()
  const check=async (saved,locale)=>{
    const prefix=saved?'history-exam-evidence':'exam-evidence'
    const list=by(prefix)
    const buttons=list.locator('button[id*="-replay-"]')
    await buttons.first().waitFor()
    assert.equal(await buttons.count(),3,await list.textContent())
    assert.equal(await list.locator('button[id*="-practice-"]').count(),2)
    assert.equal(await by(prefix+'-practice-1').count(),0)
    assert.ok(await list.evaluate(node=>node.scrollWidth<=node.clientWidth+1))
    if(locale==='sv'){
      const audit=await accessibilityChecks(page)
      for(const rule of await audit('Saved exam improvements',{recheckContrast:true}))review.add(rule)
      assert.ok(!review.has('color-contrast'))
    }
    for (const area of [1,2,3]) {
      const shortcut=by(prefix+'-replay-'+area)
      const title=await shortcut.locator('span').textContent()
      assert.equal(await shortcut.locator('span').getAttribute('lang'),locale)
      assert.equal(await shortcut.getAttribute('aria-describedby'),prefix+'-area-'+area)
      const source=page.locator((saved?'#history-exam-runs':'#exam-runs')+' ul button').filter({hasText:title})
      assert.equal(await source.count(),1,title)
      await shortcut.press('Enter')
      await by('timeline').waitFor()
      const tick=Number(await by('timeline').inputValue())
      const stage=stages[area===3?0:1]
      const finding=stage.assessment.scores[area].worst
      assert.equal(tick,finding.tick)
      const index=stage.assessment.events.findIndex(event=>event.tick===tick && event.title===finding.title)
      assert.equal(title,locale==='fi'?finding.title:stage[locale][index].title)
      assert.ok((await by('rule-events').textContent()).includes(title))
      await by('primary').press('Enter')
      await page.locator('#'+prefix+'-replay-'+area+':focus').waitFor()
    }
  }
  await check(false,'fi')
  await language('sv')
  await openPractice('exam-evidence-practice-2','koivula-school-zone')
  await by('return-exam-feedback').press('Enter')
  await page.locator('#history-exam-evidence-practice-2:focus').waitFor()
  const id=await by('history-exam').inputValue()
  await page.setViewportSize({width:320,height:680})
  await check(true,'sv')
  await page.keyboard.press('Escape')
  await page.reload()
  await language('en')
  await by('open-history').click()
  await check(true,'en')
  await openPractice('history-exam-evidence-practice-3','course-inspection')
  await by('return-exam-feedback').press('Enter')
  await page.locator('#history-exam-evidence-practice-3:focus').waitFor()
  assert.equal(await by('history-exam').inputValue(),id)
  // Remove just the road recording while the report is open.
  await page.evaluate(id=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('ajovuoro')
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('exam-replays','readwrite')
      tx.objectStore('exam-replays').delete([id,1])
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onabort=()=>reject(tx.error)
    }
  }),id)
  await by('history-exam-evidence-replay-1').press('Enter')
  await page.locator('#history-exam-replay-status:focus').waitFor()
  assert.equal(await by('history-exam-evidence').locator('button[id*="-replay-"]').count(),1)
  assert.ok(await by('history-exam-evidence-replay-3').isVisible())
  assert.ok(await by('history-exam-evidence-practice-2').isVisible())
  assert.ok(await by('timeline').isHidden())
  return {languages:3,stages:2,improvements:3,extraExercises:2,partialArchive:true,manualReview:[...review]}
}
