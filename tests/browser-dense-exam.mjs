import assert from 'node:assert/strict'
import {tsImport} from 'tsx/esm/api'
import {replayBrowser} from './replay-browser.mjs'

// Simulate a wheel sampled every tick. Match the reference driver's steering
// response, with a small variation so consecutive samples cannot be merged.
async function wheelDrive() {
  const {referenceExam}=await tsImport('../scripts/reference-exam.ts',import.meta.url)
  const {startRecording,advanceSession,newRecording}=await tsImport('../src/sim/replay.ts',import.meta.url)
  const {examProgress,pausedExamProgress}=await tsImport('../src/learning/exam-resume.ts',import.meta.url)
  const {ruralAutopilot}=await tsImport('../src/sim/rural-autopilot.ts',import.meta.url)
  const {fullLock}=await tsImport('../src/sim/vehicle.ts',import.meta.url)
  const seed=61
  const stages=await referenceExam('full',seed)
  const boundary=examProgress('full',seed,stages.slice(0,2).map(s=>s.record))
  const record=newRecording(seed,stages[2].record.scenarioId)
  record.assisted=[]
  let state=startRecording(record)
  while(state.tick<90000 && state.outcome==='driving'){
    const driver=ruralAutopilot(state)
    const steer=state.steering/fullLock
    const input={...driver,analog:true,steer:steer+(driver.steer-steer)*.065/.35+.00001*Math.sin(state.tick)}
    state=advanceSession(state,input,record.version)
    record.inputs.push(input)
  }
  assert.equal(state.tick,90000)
  assert.equal(state.outcome,'driving')
  assert.deepEqual(state.events,[])
  return JSON.stringify(pausedExamProgress(boundary,record))
}

export default async function denseExam(page,base) {
  const {by,text,click,ready}=await replayBrowser(page)
  const raw=await wheelDrive()
  assert.ok(raw.length>8*1024*1024)
  const key='ajovuoro.exam-in-progress'
  const current=()=>page.evaluate(key=>localStorage.getItem(key),key)
  const tick=async()=>Number((await text('developer-frame')).split(' ').at(-1))
  const seed='idb:seed'
  await page.goto(base+'?debug=1')
  await ready()
  await page.evaluate(async({key,seed,raw})=>{
    const db=await new Promise((ok,fail)=>{
      const open=indexedDB.open('ajovuoro')
      open.onsuccess=()=>ok(open.result)
      open.onerror=()=>fail(open.error)
    })
    const tx=db.transaction('exam-drafts','readwrite')
    tx.objectStore('exam-drafts').put(raw,seed)
    await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)})
    db.close()
    localStorage.setItem(key,seed)
    localStorage.setItem('ajovuoro.briefing-language','sv')
  },{key,seed,raw})
  async function restore(expected) {
    await page.reload()
    await ready()
    await page.waitForFunction(()=>{
      window.advance()
      return !!document.getElementById('developer-frame').textContent
    },null,{polling:25})
    await click('exam-mode')
    await by('resume-exam').waitFor()
    assert.match(await text('exam-resume-status'),/Pausad del 3\/6.*25:00/)
    await click('resume-exam')
    await page.waitForFunction(()=>{
      window.advance()
      return document.getElementById('drive-panel').dataset.mode==='paused'
    },null,{polling:25})
    assert.equal(await tick(),expected)
    assert.ok(await by('exam-pause-saved').isVisible())
  }
  async function checkKeys(expected){
    const keys=await page.evaluate(async count=>{
      const db=await new Promise(ok=>{const open=indexedDB.open('ajovuoro');open.onsuccess=()=>ok(open.result)})
      const end=performance.now()+5000
      let keys
      do {
        keys=await new Promise((ok,fail)=>{
          const read=db.transaction('exam-drafts').objectStore('exam-drafts').getAllKeys()
          read.onsuccess=()=>ok(read.result)
          read.onerror=()=>fail(read.error)
        })
        if(keys.length===count) break
        await new Promise(ok=>setTimeout(ok,25))
      } while(performance.now()<end)
      db.close()
      return keys
    },expected.length)
    assert.deepEqual(keys,expected)
  }
  await restore(90000)
  // Interrupt a database transaction and then the switch to its new key.
  for(const failure of ['database','marker','overlap']){
    const pending=await page.evaluate(({key,failure})=>{
      if(failure==='database'){
        const add=IDBObjectStore.prototype.add
        IDBObjectStore.prototype.add=function(...args){
          const result=add.apply(this,args)
          if(this.name==='exam-drafts'){
            IDBObjectStore.prototype.add=add
            this.transaction.abort()
          }
          return result
        }
      } else if(failure==='marker'){
        const write=Storage.prototype.setItem
        Storage.prototype.setItem=function(name,value){
          if(name===key){
            Storage.prototype.setItem=write
            throw new DOMException('Full','QuotaExceededError')
          }
          return write.call(this,name,value)
        }
      }
      function driveAndPause(){
        document.getElementById('primary').click()
        window.advance()
        window.advance(8)
        document.getElementById('primary').click()
      }
      driveAndPause()
      if(failure==='overlap') driveAndPause()
      return !document.getElementById('exam-save-pending').hidden && document.getElementById('exam-pause-saved').hidden
    },{key,failure})
    assert.ok(pending)
    if(failure==='overlap') break
    await by('exam-save-warning').waitFor()
    assert.equal(await current(),seed)
    await checkKeys([seed])
  }
  await by('exam-pause-saved').waitFor()
  const latest=await current()
  assert.match(latest,/^idb:/)
  assert.notEqual(latest,seed)
  await checkKeys([latest])
  await restore(90032)
  await click('primary')
  await page.keyboard.down('KeyD')
  await page.evaluate(()=>{
    for(let i=0;i<80 && document.getElementById('drive-panel').dataset.mode==='drive';i++)window.advance(8)
  })
  await page.keyboard.up('KeyD')
  assert.equal(await by('drive-panel').getAttribute('data-mode'),'self-assessment')
  assert.equal(await current(),null)
  await checkKeys([])
  return {bytes:raw.length,restoredAt:90032,rollback:true,overlap:true,cleared:true}
}
