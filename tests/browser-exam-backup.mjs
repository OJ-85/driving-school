import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Use two disposable profiles and the game's own download and restore controls.
export default async function examBackup(root,base) {
  const browser=root.context().browser()
  const source=await browser.newContext()
  const target=await browser.newContext({viewport:{width:390,height:844}})
  try {
    await source.addInitScript(()=>{
      const draw=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=values=>values instanceof Uint32Array && values.length===1 ? values.fill(0) : draw(values)
    })
    const first=await source.newPage(), second=await target.newPage()
    const field=(page,id)=>page.locator('#'+id)
    const close=(page,id)=>page.locator('#'+id+' form[method="dialog"] button').first().click()
    async function data(page) {
      await field(page,'open-settings').click()
      if (!await field(page,'data-panel').evaluate(panel=>panel.open)) await page.locator('#data-panel summary').click()
    }
    async function download(page) {
      await data(page)
      const pending=page.waitForEvent('download')
      await field(page,'export-data').click()
      const file=await pending
      const buffer=await readFile(await file.path())
      await close(page,'settings')
      return {name:file.suggestedFilename(),mimeType:'application/json',buffer}
    }
    async function restore(page,file) {
      await data(page)
      const picker=page.waitForEvent('filechooser')
      await field(page,'import-data').click()
      const chosen=await picker
      const reloaded=page.waitForEvent('domcontentloaded')
      await chosen.setFiles(file)
      await reloaded
      await field(page,'data-status').filter({hasText:'Tiedot tuotiin'}).waitFor()
      await close(page,'settings')
      await field(page,'open-history').click()
      await field(page,'exam-history-status').filter({hasText:'· 1'}).waitFor()
    }
    const url=base+'?seed=fixed'
    await first.goto(url)
    await field(first,'exam-mode').click()
    await field(first,'primary').click()
    for (const action of ['inspect-component','approve-component','finish'])
      await first.locator('[data-cabin="'+action+'"]').click()
    await field(first,'primary').click()
    await first.keyboard.down('ArrowUp')
    try { await field(first,'self-assessment').waitFor() }
    finally { await first.keyboard.up('ArrowUp') }
    const early=await download(first)
    const progress=JSON.parse(early.buffer.toString()).progress
    const [attempt]=progress['exam-attempts']
    assert.ok(attempt && !attempt.value.answers)
    const stages=progress['exam-replays'].find(row=>row.key===attempt.key).value
    assert.equal(stages.length,2)
    const impact=stages[1].assessment.events.find(event=>event.title.includes('Osuma jalankulkijaan'))?.tick
    assert.ok(impact>0)

    await second.goto(url)
    await restore(second,early)
    const form=field(second,'history-reflection')
    await form.waitFor()
    assert.equal(await field(second,'history-exam-detail').isVisible(),false)
    for (const [i,rating] of ['5','unsure','2','4'].entries()) await form.locator('select').nth(i).selectOption(rating)
    await form.locator('button').click()
    async function checkReport() {
      await field(second,'saved-exam-run-1').waitFor()
      assert.equal(await field(second,'history-exam').inputValue(),attempt.key)
      assert.deepEqual(await second.locator('#history-exam-grades tr td:first-of-type').allTextContents(),['5','En osaa arvioida','2','4'])
      assert.match(await field(second,'exam-readiness').textContent(),/0\/3/)
      const event=second.locator('#history-exam-runs ul button').filter({hasText:'Osuma jalankulkijaan'})
      await event.click()
      await field(second,'timeline').waitFor()
      assert.equal(await field(second,'timeline').inputValue(),String(impact))
      await field(second,'primary').click()
      await event.waitFor()
    }
    await checkReport()
    await close(second,'history')
    const completed=await download(second)
    const answers=JSON.parse(completed.buffer.toString()).progress['exam-attempts'][0].value.answers
    assert.equal(answers['Muiden huomioiminen'],null)
    await restore(second,early)
    await field(second,'exam-history-content').waitFor()
    assert.equal(await form.isVisible(),false,'Older backup erased the submitted reflection')
    await checkReport()
    await restore(first,completed)
    await field(first,'saved-exam-run-1').waitFor()
    assert.deepEqual(await first.locator('#history-exam-grades tr td:first-of-type').allTextContents(),['5','En osaa arvioida','2','4'])
    return {profiles:2,stages:stages.length,impact,restoredRatings:4}
  } finally { await Promise.all([source.close(),target.close()]) }
}
