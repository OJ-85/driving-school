import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'

// A recommendation must use the setup that produced the error, even if the
// learner changes the menu after the drive or the input recording expires.
export default async function practiceSettings(root, base) {
  const cases = ['course-braking-ice','course-driver-assists']
  for (const id of cases) {
    const page = await root.context().browser().newPage()
    try {
      const {by,click,ready,language,reload,text} = await replayBrowser(page)
      await page.goto(base)
      await ready()
      await language('en')
      const speed = id === cases[0]
      await by('exercise').selectOption(id)
      if (speed) await by('entry-speed').selectOption('50')
      else await click('assist-abs')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await page.evaluate(()=>{
        window.advance()
        for (const code of ['ArrowUp','KeyD']) window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
        for (let i=0;i<180 && document.getElementById('review').hidden;i++) window.advance(8)
        for (const code of ['ArrowUp','KeyD']) window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
      })
      await by('review').waitFor()
      assert.ok(await text('rule-events'),id+' needs a graded mistake')
      await reload()
      let original
      for (const state of ['current','legacy','expired']) {
        if (state !== 'current') {
          original = await page.evaluate(saved=>new Promise((resolve,reject)=>{
            const request=indexedDB.open('ajovuoro')
            request.onerror=()=>reject(request.error)
            request.onsuccess=()=>{
              const db=request.result
              const tx=db.transaction(['drive-reports','drive-replays'],'readwrite')
              const reports=tx.objectStore('drive-reports')
              if (!saved) {
                const read=reports.getAll()
                read.onsuccess=()=>{
                  saved=read.result[0]
                  const older={...saved}
                  delete older.brakingEntryKmh
                  delete older.assists
                  reports.put(older)
                }
              } else {
                for (const event of saved.assessment.events) delete event.titles
                for (const score of saved.assessment.scores) if (score.worst) delete score.worst.titles
                reports.put(saved)
                tx.objectStore('drive-replays').clear()
              }
              tx.oncomplete=()=>{db.close();resolve(saved)}
              tx.onabort=()=>reject(tx.error)
            }
          }),original)
          await reload()
        }
        await by('exercise').selectOption(id)
        if (speed) await by('entry-speed').selectOption('20')
        else await click('assist-esc')
        await click('open-history')
        await by('history-practice').waitFor()
        const label=await text('history-practice')
        assert.equal(await by('history-replay').isHidden(),state==='expired')
        if (state==='expired') {
          await by('history-evidence').press('Enter')
          const title=await by('history-evidence').locator('span').textContent()
          assert.equal(await page.locator('#saved-events li:focus > span > span[lang="fi"]').textContent(),title)
          assert.equal(await by('history-evidence').locator('span').getAttribute('lang'),'fi')
        }
        await click('history-practice')
        assert.equal(await by('exercise').inputValue(),id)
        if (speed) {
          assert.equal(await by('entry-speed').inputValue(),'50')
          assert.match(label,/50 km\/h/)
          assert.match(await text('description'),/50 km\/h/)
        } else {
          assert.equal(await by('assist-abs').isChecked(),false)
          assert.equal(await by('assist-esc').isChecked(),true)
          assert.match(label,/ABS off, ESC on/)
        }
      }
    } finally { await page.close() }
  }
  return {cases, legacy:true, expired:true}
}
