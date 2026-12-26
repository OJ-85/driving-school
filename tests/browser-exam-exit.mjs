import assert from 'node:assert/strict'
import {tsImport} from 'tsx/esm/api'
import {reopenProgress,storeExam} from './replay-browser.mjs'

// Populate an isolated profile with the same compressed archives as the
// driving test. All seeking and projection run in the production browser.
export default async function examExit(page,base) {
  const {referenceExam}=await tsImport('../scripts/reference-exam.ts',import.meta.url)
  const {examAttempt,packExamStages,finishExamStage}=await tsImport('../src/learning/exam.ts',import.meta.url)
  await page.setViewportSize({width:1280,height:720})
  const by=id=>page.locator('#'+id)
  const marker=key=>page.locator('#junction-moments [data-moment="'+key+'"]')
  const ticks={}
  for(const scenario of ['short','full','both']){
    const kind=scenario==='full'?'full':'short'
    const missMirror=scenario!=='short',missDoorCheck=scenario!=='full'
    const seed=61
    const drives=await referenceExam(kind,seed)
    {
      // Omit each check separately, then both in the same recorded drive.
      const {record,end}=drives.pop()
      const start=end.tick-end.parking.tick
      if(missMirror) {
        assert.equal(record.inputs[start].check,'mirror-center')
        delete record.inputs[start].check
      }
      if(missDoorCheck) {
        const index=start+end.parking.exit.shoulderTick-1
        assert.equal(record.inputs[index].check,'shoulder-left')
        delete record.inputs[index].check
      }
      const {playRecording}=await tsImport('../src/sim/headless.ts',import.meta.url)
      const replayed=await playRecording(record)
      drives.push(finishExamStage(replayed.state,record))
      assert.equal(drives.at(-1).assessment.events.length,scenario==='both'?2:1)
    }
    const attempt=examAttempt(drives,kind,seed)
    const stages=packExamStages(drives)
    const {end}=drives.at(-1),{parking}=end
    const offset=end.tick-parking.tick
    await page.goto(base)
    await page.waitForFunction(()=>!document.documentElement.dataset.startup &&
      !document.getElementById('guided-mode').hasAttribute('aria-busy'))
    await storeExam(page,attempt,stages)
    await by('open-history').click()
    await by('history-exam').selectOption(attempt.id)
    const form=by('history-reflection')
    await form.waitFor()
    const first=form.locator('select').first()
    const initial=await first.inputValue()
    await first.selectOption('5')
    await reopenProgress(page)
    await by('exam-history-content').waitFor({timeout:5000})
    await by('history-exam').selectOption(attempt.id)
    await form.waitFor()
    assert.equal(await first.inputValue(),initial,'A closed reflection must discard its unsaved draft')
    for(const select of await form.locator('select').all()) await select.selectOption('5')
    await form.locator('button').click()
    const last='saved-exam-run-'+(stages.length-1)
    await by(last).waitFor()
    assert.match(await by('history-exam-next-practice').textContent(),missMirror?/Peruutus ruutuun/:/Turvallinen autosta poistuminen/)
    if(missMirror) assert.match(await by('history-exam-evidence').textContent(),/Tarkista myös peili/)
    if(missDoorCheck) {
      const finding=by(last+'-event-'+(missMirror?1:0)).locator('..')
      assert.match(await finding.textContent(),/Vasen katve jäi tarkistamatta/)
      assert.doesNotMatch(await finding.textContent(),/Vasen sivupeili jäi tarkistamatta/)
      assert.match(await finding.locator('a').textContent(),/41 § 2 mom. ja harjoituksen havainnointitavoite/)
      assert.equal(await finding.locator('time').getAttribute('datetime'),'2026-12-19')
    }
    if(scenario==='both'){
      const first=by(last+'-event-0')
      assert.match(await first.textContent(),/Peili jäi tarkistamatta/)
      assert.match(await by(last+'-event-1').textContent(),/Havainnointi jäi puutteelliseksi/)
      // Equal grades in this area must lead to the first finding, even in a restored report.
      const improvement=by('history-exam-evidence-replay-2')
      assert.match(await improvement.textContent(),/Peili jäi tarkistamatta/)
      await improvement.press('Enter')
      await by('timeline').waitFor()
      assert.equal(Number(await by('timeline').inputValue()),offset+parking.uncheckedReverseTick)
      await by('primary').press('Enter')
      await page.locator('#history-exam-evidence-replay-2:focus').waitFor()
      if(process.env.ROUTE_SCREENSHOTS){
        await first.evaluate(node=>node.scrollIntoView({block:'center'}))
        await page.screenshot({path:'output/exam-depot-feedback.png'})
      }
      await first.click()
    }else if(missDoorCheck) await by(last+'-event-0').click()
    else await by(last).click()
    await by('timeline').waitFor()
    if(scenario==='short') assert.equal(Number(await by('timeline').inputValue()),offset+parking.exit.openedAt)
    if(scenario==='both') assert.equal(Number(await by('timeline').inputValue()),offset+parking.uncheckedReverseTick)
    assert.equal(Number(await by('timeline').getAttribute('max')),end.tick)
    const seek=async(key,expected)=>{
      await marker(key).click()
      assert.equal(await marker(key).getAttribute('aria-current'),'time')
      assert.equal(Number(await by('timeline').inputValue()),offset+expected)
    }
    const exit=parking.exit
    const mirror=marker('before-reverse-mirror')
    if(!missMirror){
      await seek('before-reverse-mirror',1)
      assert.match(await mirror.textContent(),/Taustapeili/)
    }else{
      assert.match(await mirror.textContent(),/Ei katsetta/)
      assert.equal(await mirror.evaluate(node=>node.tagName),'SPAN')
    }
    await seek('before-reverse-shoulder',2)
    assert.match(await marker('before-reverse-shoulder').textContent(),/Oikean olan yli/)
    assert.equal(await by('camera').textContent(),'Vaihda yläkuvaan')
    // The paths are hidden when the next frame is drawn, which can come after the click returns.
    await by('junction-paths').waitFor({state:'hidden',timeout:5000})
    const reverse=page.locator('#junction-moments [data-moment^="reverse-"]')
    await reverse.click()
    const start=Number(await by('timeline').inputValue())
    assert.ok(start>offset+2 && start<offset+exit.startTick)
    assert.equal(await by('camera').textContent(),'Vaihda ohjaamoon')
    if(missMirror){
      assert.equal(start,offset+parking.uncheckedReverseTick)
      assert.match(await reverse.textContent(),/Peruutus alkoi · Peili jäi tarkistamatta/)
      assert.equal(await page.locator('#junction-moments [aria-current=time]').count(),1)
      assert.match(await by('junction-phase').textContent(),/Tarkista myös peili/)
    }
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/exam-reverse-'+scenario+'.png'})
    ticks[scenario+'Reverse']=start
    await seek('parked',exit.startTick)
    // A replay with a fault can already be displaying the cyclist when
    // opened. Wait for the first parked frame to replace that earlier view.
    await page.waitForFunction(()=>document.getElementById('course-routes').getAttribute('display')==='inline' &&
      document.getElementById('trace-traffic-past').getAttribute('d')==='')
    assert.ok(await by('trace-traffic-future').getAttribute('d'))
    await seek('mirror-left',exit.mirrorTick)
    if(missDoorCheck){
      assert.equal(exit.shoulderTick,null)
      assert.match(await marker('shoulder-left').textContent(),/Ei katsetta/)
      assert.equal(await marker('shoulder-left').evaluate(node=>node.tagName),'SPAN')
    }else await seek('shoulder-left',exit.shoulderTick)
    await seek('door',exit.openedAt)
    await page.waitForFunction(()=>document.getElementById('trace-traffic-past').getAttribute('d'))
    assert.match(await by('shared-reading').textContent(),/Pyöräilijä ohitti oven/)
    if(missDoorCheck) assert.match(await by('junction-phase').textContent(),/Vasen katve jäi tarkistamatta/)
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/exit-'+scenario+'.png'})
    await marker('walker-0').click()
    await page.waitForFunction(()=>document.getElementById('course-routes').getAttribute('display')==='none' &&
      document.getElementById('exam-person').getAttribute('d'))
    ticks[scenario]=offset+exit.openedAt
  }
  return ticks
}
