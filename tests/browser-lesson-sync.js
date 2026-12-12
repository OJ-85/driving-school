// Run against a sync-enabled production preview backed by an isolated service.
async root => {
  const browser = root.context().browser()
  const a = await browser.newContext(), b = await browser.newContext()
  try {
    // With no shuffle the first due text question opens before the other formats.
    await b.addInitScript(() => { Math.random = () => 0.999999 })
    const first = await a.newPage(), second = await b.newPage()
    const assert = (ok, message) => { if (!ok) throw Error(message) }
    const ready = p => p.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'))
    const open = async (p, language) => {
      await p.locator('#open-settings').click()
      await p.locator('#settings-language').selectOption(language)
      const panel = p.locator('#lesson-sync')
      if (!await panel.evaluate(n => n.open)) await panel.locator('summary').click()
    }
    const close = p => p.locator('#settings form[method="dialog"] button').click()
    const sync = async (p, outcome) => {
      await p.locator('#sync-merge').click()
      await p.locator('#sync-status').filter({hasText:outcome}).waitFor()
    }
    await Promise.all([first.goto(root.url()),second.goto(root.url())])
    await Promise.all([ready(first),ready(second)])
    // Existing local data from before the account was created.
    await first.evaluate(() => new Promise((resolve,reject) => {
      const req = indexedDB.open('ajovuoro')
      req.onsuccess = () => {
        const db = req.result, tx = db.transaction(['passed-tasks','theory-reviews'],'readwrite')
        tx.objectStore('theory-reviews').put({id:'turvavali',step:2,dueDay:19000})
        const tasks = tx.objectStore('passed-tasks')
        tasks.put(true,'1/course-inspection')
        tasks.put(true,'riskiklippi/koulukatu-1')
        tasks.put(true,'teoria/private-device-mark')
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }))
    await first.reload()
    await ready(first)
    await open(first,'en')
    await first.locator('#sync-create').click()
    await first.locator('#sync-status').filter({hasText:'Account created'}).waitFor()
    await first.locator('#sync-reveal').click()
    const token = await first.locator('#sync-code').inputValue()
    assert(token.length===32,'Missing account code')
    const endpoint = '**/api/lesson-sync/merge'
    const extended = '**/api/lesson-sync/merge-theory'
    await first.route(extended,route => route.fulfill({status:404,json:{}}))
    await first.route(endpoint,route => route.fulfill({json:{keys:['1/course-inspection']}}))
    await sync(first,'This server supports lessons only')
    await first.unroute(endpoint)
    await sync(first,'This server does not support theory sync')
    await first.unroute(extended)
    await sync(first,'Theory questions scheduled for review: 1')
    await open(second,'sv')
    await second.locator('#sync-code').fill(token)
    await sync(second,'Teorifrågor i repetitionskön 1')
    await close(second)
    await second.locator('#solo-mode').click()
    if (!await second.locator('#tools-menu').evaluate(menu => menu.open)) await second.locator('#tools-summary').click()
    await second.locator('#open-clips').click()
    await second.locator('#clip-progress').filter({hasText:'1/50'}).waitFor()
    assert((await second.locator('#clip-select option[value="koulukatu-1"]').textContent()).includes(' · '),'Completed clip missing from training menu')
    await second.locator('#clip-leave').click()
    await second.locator('#open-theory').click()
    await second.locator('#theory-question').filter({hasText:'Hur väljer du avståndet'}).waitFor()
    await second.locator('#theory-answers input[value="0"]').check()
    await second.locator('#theory-submit').click()
    await second.locator('#theory-schedule').waitFor()
    await second.locator('#theory-leave').click()
    await second.locator('#guided-mode').click()
    assert(await second.locator('#lesson').inputValue()==='2','Synced completion did not unlock lesson 2')
    await second.locator('#lesson-skip summary').click()
    await second.locator('#skip-lesson').click()
    await second.waitForFunction(() => document.getElementById('lesson').value==='3')
    await open(second,'fi')
    await b.setOffline(true)
    await sync(second,'Synkronointi epäonnistui')
    await b.setOffline(false)
    await sync(second,'Teoriakysymyksiä kertausjonossa 0')
    // First still has the old due review. Retrying must download the graduation.
    await sync(first,'Theory questions scheduled for review: 0')
    const graduated = await first.evaluate(() => new Promise(resolve => {
      const open = indexedDB.open('ajovuoro')
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction(['theory-reviews','passed-tasks'])
        const review = tx.objectStore('theory-reviews').get('turvavali')
        const passed = tx.objectStore('passed-tasks').get('teoria/turvavali')
        tx.oncomplete = () => { db.close(); resolve(!review.result && passed.result === true) }
      }
    }))
    assert(graduated,'Stale device restored a completed review')
    await close(first)
    await first.locator('#guided-mode').click()
    assert(await first.locator('#lesson').inputValue()==='3','Skipped lesson did not transfer back')
    await second.reload()
    await ready(second)
    await open(second,'sv')
    assert((await second.locator('#sync-code').inputValue())==='','Account credential survived reload')
    const keys = await second.evaluate(() => new Promise(resolve => {
      const req=indexedDB.open('ajovuoro')
      req.onsuccess=()=>{
        const db=req.result, keys=db.transaction('passed-tasks').objectStore('passed-tasks').getAllKeys()
        keys.onsuccess=()=>{db.close();resolve(keys.result)}
      }
    }))
    assert(keys.length===4 && keys.includes('teoria/turvavali') && keys.includes('1/course-inspection') && keys.includes('ohitettu/2') && keys.includes('riskiklippi/koulukatu-1'),'Incorrect progress after reload')
    await second.locator('#sync-code').fill(token)
    second.once('dialog',dialog=>dialog.accept())
    await second.locator('#sync-delete').click()
    await second.locator('#sync-status').filter({hasText:'har raderats'}).waitFor()
    await open(first,'en')
    await sync(first,'could not be found')
    await close(first)
    assert(await first.locator('#lesson').inputValue()==='3','Cloud deletion changed local progress')
    return {devices:2, completed:1, skipped:1, completedClips:1, graduatedReview:true, legacyServers:2, offlineRetry:true, unrelatedDataTransferred:false, deletionVerified:true}
  } finally { await Promise.all([a.close(),b.close()]) }
}
