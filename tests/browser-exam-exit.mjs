import assert from 'node:assert/strict'
import {tsImport} from 'tsx/esm/api'

// Populate an isolated profile with the same compressed archives as the
// driving test. All seeking and projection run in the production browser.
export default async function examExit(page,base) {
  const {referenceExam}=await tsImport('../scripts/reference-exam.ts',import.meta.url)
  const {examAttempt,packExamStages,finishExamStage}=await tsImport('../src/learning/exam.ts',import.meta.url)
  await page.setViewportSize({width:1280,height:720})
  const by=id=>page.locator('#'+id)
  const marker=key=>page.locator('#junction-moments [data-moment="'+key+'"]')
  const ticks={}
  for(const kind of ['short','full']){
    const seed=61
    const drives=await referenceExam(kind,seed)
    {
      // Remove a different check in each exam. The other decision must
      // still show its own independent observations after reloading.
      const {record,end}=drives.pop()
      const tick=end.tick-end.parking.tick+(kind==='short'?end.parking.exit.shoulderTick:1)
      assert.equal(record.inputs[tick-1].check,kind==='short'?'shoulder-left':'mirror-center')
      delete record.inputs[tick-1].check
      const {playRecording}=await tsImport('../src/sim/headless.ts',import.meta.url)
      const replayed=await playRecording(record)
      drives.push(finishExamStage(replayed.state,record))
      assert.equal(drives.at(-1).assessment.events.length,1)
    }
    const attempt=examAttempt(drives,kind,seed)
    const stages=packExamStages(drives)
    const {end}=drives.at(-1),{parking}=end
    const offset=end.tick-parking.tick
    await page.goto(base)
    await page.waitForFunction(()=>!document.documentElement.dataset.startup &&
      !document.getElementById('guided-mode').hasAttribute('aria-busy'))
    await page.evaluate(async ({attempt,stages})=>{
      const db=await new Promise((ok,fail)=>{
        const open=indexedDB.open('ajovuoro')
        open.onsuccess=()=>ok(open.result)
        open.onerror=()=>fail(open.error)
      })
      const tx=db.transaction(['exam-attempts','exam-replays'],'readwrite')
      tx.objectStore('exam-attempts').put(attempt)
      const replays=tx.objectStore('exam-replays')
      replays.put(stages.map(stage=>stage.summary),attempt.id)
      stages.forEach((stage,i)=>replays.put(stage.replay,[attempt.id,i]))
      await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)})
      db.close()
    },{attempt,stages})
    await by('open-history').click()
    await by('history-exam').selectOption(attempt.id)
    const form=by('history-reflection')
    await form.waitFor()
    for(const select of await form.locator('select').all()) await select.selectOption('5')
    await form.locator('button').click()
    await by('saved-exam-run-'+(stages.length-1)).click()
    await by('timeline').waitFor()
    assert.equal(Number(await by('timeline').getAttribute('max')),end.tick)
    const seek=async(key,expected)=>{
      await marker(key).click()
      assert.equal(await marker(key).getAttribute('aria-current'),'time')
      assert.equal(Number(await by('timeline').inputValue()),offset+expected)
    }
    const exit=parking.exit
    const mirror=marker('before-reverse-mirror')
    if(kind==='short'){
      await seek('before-reverse-mirror',1)
      assert.match(await mirror.textContent(),/Taustapeili/)
    }else{
      assert.match(await mirror.textContent(),/Ei katsetta/)
      assert.equal(await mirror.evaluate(node=>node.tagName),'SPAN')
    }
    await seek('before-reverse-shoulder',2)
    assert.match(await marker('before-reverse-shoulder').textContent(),/Oikean olan yli/)
    assert.equal(await by('camera').textContent(),'Vaihda yläkuvaan')
    assert.equal(await by('junction-paths').isVisible(),false)
    const reverse=page.locator('#junction-moments [data-moment^="reverse-"]')
    await reverse.click()
    const start=Number(await by('timeline').inputValue())
    assert.ok(start>offset+2 && start<offset+exit.startTick)
    assert.equal(await by('camera').textContent(),'Vaihda ohjaamoon')
    if(kind==='full'){
      assert.equal(start,offset+parking.uncheckedReverseTick)
      assert.match(await reverse.textContent(),/Peruutus alkoi · Peili jäi tarkistamatta/)
      assert.equal(await page.locator('#junction-moments [aria-current=time]').count(),1)
      assert.match(await by('junction-phase').textContent(),/Tarkista peili/)
    }
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/exam-reverse-'+kind+'.png'})
    ticks[kind+'Reverse']=start
    await seek('parked',exit.startTick)
    // A replay with a fault can already be displaying the cyclist when
    // opened. Wait for the first parked frame to replace that earlier view.
    await page.waitForFunction(()=>document.getElementById('course-routes').getAttribute('display')==='inline' &&
      document.getElementById('trace-traffic-past').getAttribute('d')==='')
    assert.ok(await by('trace-traffic-future').getAttribute('d'))
    await seek('mirror-left',exit.mirrorTick)
    if(kind==='short'){
      assert.equal(exit.shoulderTick,null)
      assert.match(await marker('shoulder-left').textContent(),/Ei katsetta/)
      assert.equal(await marker('shoulder-left').evaluate(node=>node.tagName),'SPAN')
    }else await seek('shoulder-left',exit.shoulderTick)
    await seek('door',exit.openedAt)
    await page.waitForFunction(()=>document.getElementById('trace-traffic-past').getAttribute('d'))
    assert.match(await by('shared-reading').textContent(),/Pyöräilijä ohitti oven/)
    if(kind==='short') assert.match(await by('junction-phase').textContent(),/vasen katve/)
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/exit-'+kind+'.png'})
    await marker('walker-0').click()
    await page.waitForFunction(()=>document.getElementById('course-routes').getAttribute('display')==='none' &&
      document.getElementById('exam-person').getAttribute('d'))
    ticks[kind]=offset+exit.openedAt
  }
  return ticks
}
