import assert from 'node:assert/strict'
import {accessibilityChecks,checkContrast} from './accessibility.mjs'

// Leave a real failed inspection unanswered. Add a more recent pass to exercise
// the case where the default picker selection cannot unlock the readiness meter.
export default async function examReflection(page,base) {
  const by=id=>page.locator('#'+id)
  const picker=by('history-exam'), form=by('history-reflection')
  const ratings=form.locator('select')
  await page.addInitScript(()=>{
    const draw=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===1 ? a.fill(60) : draw(a)
  })
  await page.goto(base)
  await by('exam-mode').click()
  await by('exam-format').selectOption('full')
  await by('primary').click()
  for (const action of ['inspect-component','approve-component','finish'])
    await page.locator('[data-cabin="'+action+'"]').click()
  await by('self-assessment').waitFor()
  const pendingId=await page.evaluate(async()=>{
    const db=await new Promise((ok,fail)=>{
      const req=indexedDB.open('ajovuoro')
      req.onsuccess=()=>ok(req.result)
      req.onerror=()=>fail(req.error)
    })
    const tx=db.transaction('exam-attempts','readwrite'), store=tx.objectStore('exam-attempts')
    const all=store.getAll()
    all.onsuccess=()=>{
      const [attempt]=all.result
      // Older profiles can contain an empty object or a partial Map. Neither
      // is a submitted reflection and both must accept a later submission.
      store.put({...attempt,answers:new Map([[attempt.scores[0].area,3]])})
      store.put({...attempt,id:'older',endedAt:attempt.endedAt-60000,answers:{}})
      const answers=new Map(attempt.scores.map(row=>[row.area,4]))
      store.put({id:'later',kind:'short',endedAt:attempt.endedAt+60000,ticks:54000,
        reason:null,answers,scores:attempt.scores.map(row=>({area:row.area,grade:4}))})
    }
    await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)})
    db.close()
    return all.result[0].id
  })
  await page.reload()
  await page.setViewportSize({width:320,height:680})
  const audit=await accessibilityChecks(page)
  const detail=by('exam-streak-detail'), links=detail.locator('button')
  const current=()=>detail.locator('button[aria-current="true"]').getAttribute('value')

  const resume=by('history-resume-reflection'), selection=by('history-exam-selection')
  const focus=()=>page.evaluate(()=>document.activeElement.id)
  const open=async()=>{
    await by('open-history').click()
    await picker.waitFor()
    assert.equal(await picker.inputValue(),'later')
    assert.ok(await by('exam-streak').isHidden(),'An incomplete self-assessment unlocked the readiness meter')
  }
  const close=async()=>{
    await page.keyboard.press('Escape')
    await by('history').waitFor({state:'hidden'})
  }
  for(const [language,action,pending] of [
    ['sv','Fortsätt din egen bedömning','Fullständigt körprov · Egen bedömning saknas'],
    ['en','Continue self-assessment','Full driving test · Self-assessment pending'],
    ['fi','Jatka itsearviointia','Täysi koeajo · Itsearviointi kesken'],
  ]) {
    await by('open-settings').click()
    await by('settings-language').selectOption(language)
    await page.locator('#settings form[method="dialog"] button').click()
    await open()
    const summary=detail.locator('summary')
    assert.equal(await summary.textContent(),{fi:'Mitkä koeajot vaikuttavat mittariin?',sv:'Vilka körprov påverkar mätaren?',en:'Which tests count towards readiness?'}[language])
    await summary.press('Enter')
    assert.deepEqual(await links.allTextContents(),(await picker.locator('option').allTextContents()).slice(0,2))
    assert.ok((await links.last().textContent()).endsWith(pending))
    assert.equal(await current(),'later')
    assert.ok(await by('history').evaluate(el=>el.scrollWidth<=el.clientWidth))
    if(language==='en') {
      await links.first().scrollIntoViewIfNeeded()
      const review=await audit('Driving test streak',{recheckContrast:true,measureText:el=>checkContrast(el,true)})
      assert.ok(!review.includes('color-contrast'))
    }
    assert.ok((await resume.textContent()).startsWith(action))
    await resume.press('Enter')
    assert.equal(await picker.inputValue(),pendingId)
    assert.equal(await selection.textContent(),pending)
    assert.equal(await focus(),'history-reflection-rating-0')
    assert.equal(await ratings.first().inputValue(),'')
    assert.ok(await by('history-exam-detail').isHidden())
    await ratings.first().selectOption('3')
    assert.equal(await current(),pendingId)
    await links.first().click()
    assert.equal(await focus(),'history-exam-selection')
    assert.equal(await picker.inputValue(),'later')
    assert.ok(await by('history-exam-detail').isVisible())
    await picker.selectOption('older')
    assert.equal(await detail.locator('[aria-current]').count(),0)
    assert.equal(await ratings.first().inputValue(),'')
    await ratings.first().selectOption('2')
    await picker.selectOption('later')
    assert.ok(await by('exam-streak').isHidden())
    await links.last().press('Enter')
    assert.equal(await current(),pendingId)
    assert.equal(await focus(),'history-reflection-rating-1')
    assert.equal(await ratings.first().inputValue(),'3')
    assert.ok(await by('history-exam-detail').isHidden())
    if (language!=='fi') {
      await summary.press('Enter')
      await close()
    }
  }
  for(const [i,value] of ['unsure','4','2'].entries()) await ratings.nth(i+1).selectOption(value)
  await form.locator('button').press('Enter')
  await by('saved-exam-run-0').waitFor()
  assert.equal(await focus(),'history-exam-selection')
  assert.equal(await selection.textContent(),'Täysi koeajo · Hylätty')
  assert.equal(await current(),pendingId)
  assert.equal(await links.count(),2)
  assert.match(await links.last().textContent(),/Täysi koeajo · Hylätty$/)
  assert.match(await by('history-exam-summary').textContent(),/Hyväksyit viallisen/)
  assert.match(await by('exam-readiness').textContent(),/1\/3/)
  const grades=by('history-exam-grades')
  assert.deepEqual(await grades.locator('td:first-of-type').allTextContents(),['3','En osaa arvioida','4','2'])
  for (const width of [320,1280]) {
    await page.setViewportSize({width,height:680})
    const layout=await grades.evaluate(body=>{
      const dialog=body.closest('dialog')
      const rows=Array.from(body.rows,row=>Array.from(row.cells,cell=>cell.getBoundingClientRect()))
      // Firefox rounds adjacent box coordinates independently.
      const before=(end,start)=>end<=start+0.01
      return {
        fits:dialog.scrollWidth<=dialog.clientWidth,
        separate:rows.every(([area,own,game])=>before(area.bottom,own.top) && before(own.right,game.left)),
        aligned:rows.every(([area,own,game])=>before(area.right,own.left) && before(own.right,game.left)),
      }
    })
    assert.deepEqual(layout,{fits:true,separate:width===320,aligned:width===1280})
  }
  await by('saved-exam-run-0').press('Enter')
  await by('timeline').waitFor()
  await by('primary').press('Enter')
  await page.locator('#saved-exam-run-0:focus').waitFor()
  assert.equal(await picker.inputValue(),pendingId)
  await resume.press('Enter')
  assert.equal(await picker.inputValue(),'older')
  assert.equal(await ratings.first().inputValue(),'')
  for(const field of await ratings.all()) await field.selectOption('4')
  await form.locator('button').press('Enter')
  await by('history-exam-restore').waitFor()
  assert.equal(await focus(),'history-exam-selection')
  assert.ok(await resume.isHidden())
  assert.match(await by('exam-readiness').textContent(),/1\/3/)
  await page.reload()
  await by('open-history').click()
  await picker.waitFor()
  await picker.selectOption(pendingId)
  await by('saved-exam-run-0').waitFor()
  assert.deepEqual(await grades.locator('td:first-of-type').allTextContents(),['3','En osaa arvioida','4','2'])
  assert.ok(await resume.isHidden())
  return {languages:3,passStreak:1,recorded:true,missingRecording:true,partialRecovered:true}
}
