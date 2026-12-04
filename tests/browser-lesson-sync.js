// Run against a sync-enabled production preview backed by an isolated service.
async root => {
  const browser = root.context().browser()
  const a = await browser.newContext(), b = await browser.newContext()
  try {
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
        const db = req.result, tx = db.transaction('passed-tasks','readwrite')
        const tasks = tx.objectStore('passed-tasks')
        tasks.put(true,'1/course-inspection')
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
    await sync(first,'1')
    await open(second,'sv')
    await second.locator('#sync-code').fill(token)
    await sync(second,'1')
    await close(second)
    await second.locator('#guided-mode').click()
    assert(await second.locator('#lesson').inputValue()==='2','Synced completion did not unlock lesson 2')
    await second.locator('#lesson-skip summary').click()
    await second.locator('#skip-lesson').click()
    await second.waitForFunction(() => document.getElementById('lesson').value==='3')
    await open(second,'fi')
    await b.setOffline(true)
    await sync(second,'Synkronointi epäonnistui')
    await b.setOffline(false)
    await sync(second,'2')
    await sync(first,'2')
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
    assert(keys.length===2 && keys.includes('1/course-inspection') && keys.includes('ohitettu/2'),'Unrelated data crossed devices')
    await second.locator('#sync-code').fill(token)
    second.once('dialog',dialog=>dialog.accept())
    await second.locator('#sync-delete').click()
    await second.locator('#sync-status').filter({hasText:'har raderats'}).waitFor()
    await open(first,'en')
    await sync(first,'could not be found')
    await close(first)
    assert(await first.locator('#lesson').inputValue()==='3','Cloud deletion changed local progress')
    return {devices:2, completed:1, skipped:1, offlineRetry:true, unrelatedDataTransferred:false, deletionVerified:true}
  } finally { await Promise.all([a.close(),b.close()]) }
}
