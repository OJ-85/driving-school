// Two independent profiles each finish a drive and exchange the archived feedback and playback.
async root => {
  const browser = root.context().browser(), a = await browser.newContext(), b = await browser.newContext()
  try {
    const first = await a.newPage(), second = await b.newPage()
    const field = (page,id) => page.locator('#'+id)
    const button = (page,name) => page.getByRole('button',{name,exact:true})
    const settings = async page => {
      await field(page,'open-settings').click()
      const panel = field(page,'lesson-sync')
      if (!await panel.evaluate(node => node.open)) await panel.locator('summary').click()
    }
    const merge = async (page,message) => {
      await field(page,'sync-merge').click()
      await field(page,'sync-status').filter({hasText:message}).waitFor()
    }
    async function archives(page) {
      return page.evaluate(() => new Promise((resolve,reject) => {
        const open = indexedDB.open('ajovuoro')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result, tx = db.transaction(['drive-reports','drive-replays'])
          const reports = tx.objectStore('drive-reports').getAll()
          const replays = tx.objectStore('drive-replays').getAll(), ids = tx.objectStore('drive-replays').getAllKeys()
          tx.oncomplete = () => {
            db.close()
            resolve(reports.result.map(report => ({report,replay:replays.result[ids.result.indexOf(report.id)]})))
          }
          tx.onabort = () => { db.close(); reject(tx.error) }
        }
      }))
    }
    await Promise.all([first.goto(root.url()),second.goto(root.url())])
    for (const page of [first,second]) {
      await button(page,'Opetuspolku').click()
      await button(page,'Aloita tehtävä').click()
      if (page === second) await button(page,'Sulje ovi').click()
      await button(page,'Päätä tarkastus').click()
      await button(page,'Katso uusinta').waitFor()
      await settings(page)
    }
    const [original] = await archives(first), [other] = await archives(second)
    if (!original.replay || !other.replay || original.report.id === other.report.id) throw Error('Missing local drives')
    await field(first,'sync-create').click()
    await field(first,'sync-status').filter({hasText:'Tili luotu'}).waitFor()
    const code = await field(first,'sync-code').inputValue()
    const negotiation = '**/api/lesson-sync/merge-theory'
    await first.route(negotiation,route => {
      const body = route.request().postDataJSON()
      delete body.driveHistory
      return route.continue({postData:JSON.stringify(body)})
    })
    await merge(first,'Tämä palvelin ei tue harjoitusajojen synkronointia')
    await first.unroute(negotiation)
    await merge(first,'Harjoitusajoja uusintoineen 1')
    await field(second,'sync-code').fill(code)
    await second.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function(...args) {
        if (this.name === 'drive-replays') {
          IDBObjectStore.prototype.put = put
          throw new DOMException('Simulated storage error','QuotaExceededError')
        }
        return put.apply(this,args)
      }
    })
    await merge(second,'Harjoitusajojen ja uusintojen synkronointi jäi kesken')
    if ((await archives(second)).length !== 1) throw Error('Failed import left a partial drive')
    const endpoint = '**/api/lesson-sync/drive-history'
    await second.route(endpoint,route => route.request().postDataJSON().replay
      ? route.fulfill({status:413,json:{}}) : route.continue())
    await merge(second,'Koon tai tiedostomuodon vuoksi siirtämättä jäi 1 ajoa.')
    if ((await archives(second)).length !== 2) throw Error('Rejected upload prevented the download')
    await second.unroute(endpoint)
    await merge(second,'Harjoitusajoja uusintoineen 2')
    await merge(first,'Harjoitusajoja uusintoineen 2')
    let fullTransfers = 0
    await second.route('**/api/lesson-sync/drive-history',route => {
      if (!Object.hasOwn(route.request().postDataJSON(),'after')) fullTransfers++
      return route.continue()
    })
    await merge(second,'Harjoitusajoja uusintoineen 2')
    if (fullTransfers) throw Error('Repeated sync transferred existing replays')
    const expected = JSON.stringify([original,other].sort((a,b) => a.report.id.localeCompare(b.report.id)))
    for (const page of [first,second]) {
      if (JSON.stringify(await archives(page)) !== expected) throw Error('Stored feedback or replay inputs differ')
    }
    await second.reload()
    await button(second,'Edistyminen').click()
    await field(second,'history-status').filter({hasText:'· 2'}).waitFor()
    await field(second,'history-drive').selectOption(original.report.id)
    await second.locator('#saved-events button').first().click()
    await button(second,'Palaa edistymiseen').waitFor()
    if (Number(await field(second,'timeline').inputValue()) !== original.report.assessment.events[0].tick) throw Error('Wrong replay event position')
    // A damaged assessment left by an older import must not hang sync or be uploaded.
    await first.evaluate(({report,replay})=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('ajovuoro')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result, tx=db.transaction(['drive-reports','drive-replays'],'readwrite')
        report.id='d'.repeat(32)
        delete report.assessment
        tx.objectStore('drive-reports').add(report)
        tx.objectStore('drive-replays').add(replay,report.id)
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>{db.close();reject(tx.error)}
      }
    }),original)
    let uploads=0
    await first.route(endpoint,route=>{
      if (route.request().postDataJSON().replay) uploads++
      return route.continue()
    })
    await merge(first,'Koon tai tiedostomuodon vuoksi siirtämättä jäi 1 ajoa.')
    if (uploads || (await archives(first)).length!==3) throw Error('Damaged drive was uploaded or removed')
    return {devices:2,pairedDrives:2,atomicRetry:true,oversizeNotice:true,olderServer:true,unchangedReplayTransfers:fullTransfers,archivedEvent:true,damagedSkipped:true}
  } finally { await Promise.all([a.close(),b.close()]) }
}
