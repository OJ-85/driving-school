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
    await field(second,'open-settings').click()
    await field(second,'settings-language').selectOption('fi')
    await close(second,'settings')
    const completed=await download(second)
    const answers=JSON.parse(completed.buffer.toString()).progress['exam-attempts'][0].value.answers
    assert.equal(answers['Muiden huomioiminen'],null)
    const snapshot=JSON.parse(completed.buffer.toString())
    const asFile=value=>({...completed,buffer:Buffer.from(JSON.stringify(value))})
    // A second copy must preserve the learner's submitted ratings and existing recording.
    const duplicate=structuredClone(snapshot)
    duplicate.progress['exam-attempts'][0].value.answers['Ajoneuvon käsittely']=1
    duplicate.progress['exam-replays'].find(row=>row.key===attempt.key).value[0].assessment.suggestion='A different summary'
    duplicate.progress['exam-replays'].find(row=>Array.isArray(row.key)).value.seed++
    await restore(second,asFile(duplicate))
    await close(second,'history')
    const repeated=JSON.parse((await download(second)).buffer.toString())
    assert.deepEqual(repeated.progress['exam-attempts'][0].value.answers,answers)
    assert.deepEqual(repeated.progress,snapshot.progress)

    const invalid=[
      (exam)=>{exam.reason=null},
      (exam)=>{exam.scores[0].grade=8},
      (exam)=>{exam.endedAt++},
      (_,rows)=>{rows.push(rows[0])},
      (_,rows)=>{rows.find(row=>Array.isArray(row.key)).value.runs[0].ticks++},
      (_,rows)=>{rows.find(row=>Array.isArray(row.key)).value.runs[0].input.look=42},
      (_,rows)=>{rows.find(row=>row.key===attempt.key).value.reverse()},
    ]
    for (const change of invalid) {
      const damaged=structuredClone(snapshot)
      damaged.progress['passed-tasks'].push({key:'bad-exam',value:true})
      damaged.preferences['ajovuoro.briefing-language']='en'
      change(damaged.progress['exam-attempts'][0].value,damaged.progress['exam-replays'])
      await data(second)
      const choice=second.waitForEvent('filechooser')
      await field(second,'import-data').click()
      await (await choice).setFiles(asFile(damaged))
      await field(second,'data-status').filter({hasText:'Koehistoriaa ei tuotu'}).waitFor({timeout:5000})
      if(change===invalid.at(-1)) {
        for(const [language,notice] of [['sv','Provhistoriken importerades inte'],['en','Driving test history could not be imported'],['fi','Koehistoriaa ei tuotu']]) {
          await field(second,'settings-language').selectOption(language)
          await field(second,'data-status').filter({hasText:notice}).waitFor()
        }
      }
      await close(second,'settings')
      const unchanged=JSON.parse((await download(second)).buffer.toString())
      assert.deepEqual(unchanged.progress,snapshot.progress)
      assert.deepEqual(unchanged.preferences,snapshot.preferences)
    }
    await restore(second,early)
    await field(second,'exam-history-content').waitFor()
    assert.equal(await form.isVisible(),false,'Older backup erased the submitted reflection')
    await checkReport()
    await restore(first,completed)
    await field(first,'saved-exam-run-1').waitFor()
    assert.deepEqual(await first.locator('#history-exam-grades tr td:first-of-type').allTextContents(),['5','En osaa arvioida','2','4'])
    const offline=browser.browserType().name()==='chromium'
    if (offline) {
      await close(second,'history')
      await second.waitForFunction(()=>!!navigator.serviceWorker.controller)
      await field(second,'open-settings').click()
      await second.locator('#offline-panel summary').click()
      await field(second,'offline-save').click()
      await field(second,'offline-status').filter({hasText:'Peli on valmis'}).waitFor({timeout:90000})
      await target.setOffline(true)
      await second.reload()
      await field(second,'open-history').click()
      await field(second,'saved-exam-run-1').waitFor()
    }

    // The only result is unreadable. Recover grades from a pre-reflection file
    // against local recordings and keep the learner's submitted answers.
    await close(second,'history')
    await second.evaluate(id=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('ajovuoro')
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        const db=request.result
        const tx=db.transaction('exam-attempts','readwrite')
        const store=tx.objectStore('exam-attempts')
        const row=store.get(id)
        row.onsuccess=()=>store.put({...row.result,scores:[]})
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>{db.close();reject(tx.error)}
      }
    }),attempt.key)
    await field(second,'open-history').click()
    const fix=field(second,'history-repair-exams')
    await fix.waitFor()
    assert.ok(await field(second,'exam-history-picker').isHidden())
    const selection=second.waitForEvent('filechooser')
    await fix.click()
    await (await selection).setFiles(early)
    await field(second,'history-repair-status').filter({hasText:'Korjattuja koetuloksia · 1'}).waitFor({timeout:5000})
    assert.ok(await fix.isHidden())
    await checkReport()
    await close(second,'history')
    assert.deepEqual(JSON.parse((await download(second)).buffer.toString()).progress,snapshot.progress)
    await field(second,'open-history').click()
    await field(second,'saved-exam-run-1').waitFor()

    // Lose only the road inputs and try an unrelated file before restoring.
    const restoreButton=field(second,'history-exam-restore')
    const notice=field(second,'history-exam-replay-status')
    const choose=async file=>{
      const chooser=second.waitForEvent('filechooser')
      await restoreButton.click()
      await (await chooser).setFiles(file)
    }
    const remove=async keys=>{
      await close(second,'history')
      await second.evaluate(keys=>new Promise((resolve,reject)=>{
        const request=indexedDB.open('ajovuoro')
        request.onerror=()=>reject(request.error)
        request.onsuccess=()=>{
          const db=request.result
          const tx=db.transaction('exam-replays','readwrite')
          for (const key of keys) tx.objectStore('exam-replays').delete(key)
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>{db.close();reject(tx.error)}
        }
      }),keys)
      await field(second,'open-history').click()
      await restoreButton.waitFor()
    }
    // Merge complementary backups. Keep the existing inspection and fill only the road.
    await remove([[attempt.key,1]])
    await close(second,'history')
    const roadOnly=structuredClone(duplicate)
    roadOnly.progress['exam-replays']=roadOnly.progress['exam-replays'].filter(row=>!Array.isArray(row.key)||row.key[1]===1)
    await restore(second,asFile(roadOnly))
    await checkReport()
    await close(second,'history')
    assert.deepEqual(JSON.parse((await download(second)).buffer.toString()).progress,snapshot.progress)
    await field(second,'open-history').click()
    await field(second,'saved-exam-run-1').waitFor()
    await remove([[attempt.key,1]])
    await choose({...early,buffer:Buffer.from('{}')})
    await notice.filter({hasText:'Kokeile toista varmuuskopiota'}).waitFor()
    assert.equal(await field(second,'saved-exam-run-1').isVisible(),false)
    await field(second,'saved-exam-run-0').waitFor()
    const file=JSON.parse(early.buffer.toString())
    file.progress['exam-replays'].find(row=>row.key===attempt.key).value[0].assessment.suggestion='Keep the local summary'
    file.preferences['ajovuoro.briefing-language']='sv'
    file.progress['exam-attempts'].push({key:'other',value:{...attempt.value,id:'other'}})
    file.progress['passed-tasks'].push({key:'unrelated',value:true})
    const selective={...early,buffer:Buffer.from(JSON.stringify(file))}
    await choose(selective)
    await notice.filter({hasText:'tallenteet ovat käytettävissä'}).waitFor()
    await second.waitForFunction(()=>document.activeElement?.id==='saved-exam-run-1')
    assert.equal(await restoreButton.isVisible(),false)
    await checkReport()
    await close(second,'history')
    const after=JSON.parse((await download(second)).buffer.toString())
    assert.deepEqual(after.progress,JSON.parse(completed.buffer.toString()).progress)
    assert.notEqual(after.preferences['ajovuoro.briefing-language'],'sv')

    // A missing archive needs its summary and both stages. A failed last
    // insert must leave no partial recovery. Retry with the identical file.
    await field(second,'open-history').click()
    await field(second,'saved-exam-run-1').waitFor()
    await remove([attempt.key,[attempt.key,0],[attempt.key,1]])
    await second.evaluate(()=>{
      const add=IDBObjectStore.prototype.add
      IDBObjectStore.prototype.add=function(value,key){
        if (this.name==='exam-replays' && Array.isArray(key) && key[1]===1) {
          IDBObjectStore.prototype.add=add
          this.transaction.abort()
          return
        }
        return add.call(this,value,key)
      }
    })
    await choose(early)
    await notice.filter({hasText:'Tallennus epäonnistui'}).waitFor()
    await close(second,'history')
    assert.deepEqual(JSON.parse((await download(second)).buffer.toString()).progress['exam-replays'],[])
    await field(second,'open-history').click()
    await choose(early)
    await notice.filter({hasText:'tallenteet ovat käytettävissä'}).waitFor()
    await second.waitForFunction(()=>document.activeElement?.id==='saved-exam-run-0')
    await second.reload()
    await field(second,'open-history').click()
    await checkReport()

    // Another tab can damage an input without deleting its key. A plausible
    // extra tick must not play against the original event timeline.
    const change=async (key,value)=>second.evaluate(([key,value])=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('ajovuoro')
      request.onerror=()=>reject(request.error)
      request.onsuccess=()=>{
        const db=request.result
        const tx=db.transaction('exam-replays','readwrite')
        tx.objectStore('exam-replays').put(value,key)
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>{db.close();reject(tx.error)}
      }
    }),[key,value])
    const road=structuredClone(progress['exam-replays'].find(row=>row.key[1]===1).value)
    road.runs.at(-1).ticks++
    await change([attempt.key,1],road)
    await second.locator('#history-exam-runs ul button').filter({hasText:'Osuma jalankulkijaan'}).click()
    await second.locator('#history-exam-restore:visible, #timeline:visible').waitFor()
    assert.ok(await restoreButton.isVisible(),'An altered recording opened instead of offering repair')
    await second.waitForFunction(()=>document.activeElement?.id==='history-exam-replay-status')
    assert.match(await notice.textContent(),/vioittunut/)
    assert.equal(await field(second,'saved-exam-run-1').count(),0)
    assert.match(await field(second,'history-exam-runs').textContent(),/Osuma jalankulkijaan/)
    await field(second,'saved-exam-run-0').click()
    await field(second,'timeline').waitFor()
    await field(second,'primary').click()
    await restoreButton.waitFor()
    await choose(selective)
    await notice.filter({hasText:'tallenteet ovat käytettävissä'}).waitFor()
    await checkReport()
    await close(second,'history')
    assert.deepEqual(JSON.parse((await download(second)).buffer.toString()).progress,snapshot.progress)

    // Never render events from a different stage. A matching backup can
    // restore the damaged index without touching the result or reflection.
    await change(attempt.key,[...stages].reverse())
    await field(second,'open-history').click()
    await restoreButton.waitFor()
    assert.equal(await field(second,'history-exam-stages').isVisible(),false)
    assert.ok(await field(second,'history-exam-grades').isVisible())
    await choose(early)
    await notice.filter({hasText:'tallenteet ovat käytettävissä'}).waitFor()
    await checkReport()
    return {profiles:2,stages:stages.length,impact,restoredRatings:4,protectedRatings:true,rejected:invalid.length,languages:3,partialMerge:true,selective:true,rollback:true,damagedStage:true,damagedIndex:true,offline}
  } finally { await Promise.all([source.close(),target.close()]) }
}
