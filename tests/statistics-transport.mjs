import assert from 'node:assert/strict'
import { once } from 'node:events'
import { By } from 'selenium-webdriver'
import { createLessonSyncServer } from '../scripts/lesson-sync.mjs'

export async function startStatisticsCheck() {
  const endpoint = '/api/practice-statistics'
  const server = createLessonSyncServer(':memory:', {practiceStats:true})
  const received = []
  server.on('request', (request, response) => {
    if (request.method !== 'POST' || request.url !== endpoint) return
    const headers = ['cookie','authorization','referer'].filter(header => header in request.headers)
    response.on('finish', () => received.push({headers, status:response.statusCode}))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    proxy: { [endpoint]: 'http://127.0.0.1:' + server.address().port },
    close: () => new Promise(resolve => server.close(resolve)),
    async enable(driver, visible) {
      await driver.manage().addCookie({name:'statistics-cookie-check', value:'fixture', path:'/', httpOnly:true})
      const status = await driver.executeAsyncScript((url, done) => {
        fetch(url, {method:'POST', credentials:'include', referrerPolicy:'no-referrer',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({scenario:'course-inspection', result:'finished', area:null, seconds:null}),
        }).then(response => done(response.status), () => done(0))
      }, endpoint)
      assert.equal(status,400)
      assert.deepEqual(received, [{headers:['cookie'], status:400}], 'Expected the test cookie to reach the collector')
      await (await visible(By.id('open-settings'))).click()
      const consent = await driver.findElement(By.id('share-practice-statistics'))
      if (!await consent.isDisplayed()) await (await visible(By.css('#data-panel summary'))).click()
      assert.equal(await consent.isSelected(), false)
      await consent.click()
      await (await visible(By.css('#settings form[method="dialog"] button'))).click()
    },
    async verifyDrive(driver) {
      await driver.wait(() => received.length >= 2, 10000, 'No statistics request after the opted-in drive')
      assert.deepEqual(received.slice(1), [{headers:[], status:204}], 'Expected one anonymous drive at the collector')
    },
  }
}
