import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function examPreparation(page,base) {
  const {by,text,ready,click,language,reload}=await replayBrowser(page)
  const loaded=()=>page.waitForFunction(()=>!document.getElementById('guided-mode').hasAttribute('aria-busy'),null,{polling:25})
  await page.goto(base+'?seed=fixed')
  await ready()
  await loaded()
  await click('exam-mode')
  assert.match(await text('exam-preparation'),/0\/8/)
  assert.match(await text('exam-lesson'),/^Tunti 1 · /)
  // Eight lessons are complete overall, but lesson 5 was skipped after its first task.
  await page.evaluate(async()=>{
    localStorage.setItem('ajovuoro.lesson-series','risk')
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('ajovuoro')
      request.onsuccess=()=>resolve(request.result)
      request.onerror=()=>reject(request.error)
    })
    const tx=db.transaction('passed-tasks','readwrite')
    for(const key of [
      '1/course-inspection','2/course-start-stop','3/course-steering','4/course-reverse',
      '5/koivula-empty','ohitettu/5','6/koivula-pedestrian','6/koivula-stopped-at-crossing',
      '6/koivula-cycle-turn','7/koivula-yield','7/koivula-stop','8/koivula-roundabout',
      '9/koivula-signals-red','9/koivula-signals-amber','9/koivula-protected-left',
    ]) tx.objectStore('passed-tasks').put(true,key)
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)})
    db.close()
  })
  await reload()
  await loaded()
  await click('exam-mode')
  await by('exam-format').selectOption('full')
  for(const [locale,lesson] of [['fi','Tunti'],['sv','Lektion'],['en','Lesson']]) {
    await language(locale)
    assert.ok(await by('exam-lesson').isVisible())
    assert.match(await text('exam-preparation'),/7\/8/)
    assert.ok((await text('exam-lesson')).startsWith(lesson+' 5 · '))
  }
  if(process.env.EXAM_SCREENSHOTS) {
    await by('exam-readiness-hint').evaluate(n=>n.scrollIntoView({block:'center'}))
    await page.screenshot({path:'output/exam-lesson.png'})
  }
  await click('exam-lesson')
  assert.equal(await by('lesson-series').inputValue(),'basic')
  assert.equal(await by('lesson').inputValue(),'5')
  assert.match(await text('stage'),/Task 2\/2/)
  const extra=by('lesson-extras').locator('button').first()
  await extra.evaluate(node=>node.click())
  assert.equal(await text('return-lesson'),'Back to lesson 5')
  await language('sv')
  assert.equal(await text('return-lesson'),'Tillbaka till lektion 5')
  await click('return-lesson')
  assert.equal(await by('lesson').inputValue(),'5')
  assert.match(await text('stage'),/Uppgift 2\/2/)
  await language('en')
  await reload()
  await loaded()
  assert.ok(await by('lesson-picker').isVisible())
  assert.equal(await by('lesson').inputValue(),'5')
  assert.match(await text('stage'),/Task 2\/2/)
  assert.ok(await by('exam-briefing').isHidden())
  assert.ok(await by('lesson-exam').isHidden())
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await page.evaluate(()=>{
    const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
    window.advance()
    key('ArrowDown',true)
    key('ArrowLeft',true)
    // Keep every input on its original 60 Hz tick. Give the software renderer
    // time to drain its command queue before navigating away from the drive.
    const gl=document.querySelector('canvas').getContext('webgl2')
    const speed=document.getElementById('speed')
    let accelerating=false
    for(let i=0;i<2000 && document.getElementById('review').hidden;i+=5) {
      if(i===15) key('ArrowLeft',false)
      if(i===20) key('ArrowRight',true)
      if(i===40) key('ArrowRight',false)
      if(i===450) {key('ArrowDown',false);key('ArrowUp',true);accelerating=true}
      if(accelerating && Number(speed.textContent)>=25) {key('ArrowUp',false);accelerating=false}
      window.advance(5)
      if(i%125===120) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    }
    key('ArrowUp',false)
    if(gl.isContextLost()) throw Error('Junction WebGL context lost')
  })
  assert.equal((await text('rule-events')).trim(),'')
  assert.ok(await by('lesson-exam').isVisible(),await text('description'))
  assert.match(await text('lesson-exam'),/Short driving test briefing · 15 min/)
  assert.ok(await by('continue-lesson').isVisible())
  await click('review')
  assert.ok(await by('lesson-exam').isHidden())
  await click('primary')
  await click('lesson-exam')
  assert.ok(await by('exam-briefing').isVisible())
  assert.equal(await by('exam-format').inputValue(),'short')
  assert.ok(await by('exam-readiness-hint').isHidden())
  await reload()
  await loaded()
  assert.equal(await by('lesson').inputValue(),'10')
  await click('exam-mode')
  assert.ok(await by('exam-readiness-hint').isHidden())
  await click('solo-mode')
  await reload()
  await loaded()
  assert.ok(await by('exercise-picker').isVisible())
  return {completedBefore:7,resumed:'5/2',completedAfter:8,format:'short'}
}
