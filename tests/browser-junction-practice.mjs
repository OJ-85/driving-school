import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'

export default async function junctionPractice(page, base) {
  const {by, click, ready, language, reload} = await replayBrowser(page)
  const picker = by('history-drive')
  const practise = by('history-junction')
  const density = by('traffic-density')
  const junction = 'koivula-rain-yield'
  await page.goto(base)
  await ready()
  await language('en')
  await by('exercise').selectOption(junction)
  for (const setting of ['', 'quiet', 'busy']) {
    await density.selectOption(setting)
    await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
    await click('primary')
    await page.evaluate(() => {
      window.advance()
      window.dispatchEvent(new KeyboardEvent('keydown', {code:'ArrowUp', bubbles:true}))
      for (let i=0; i<120 && document.getElementById('review').hidden; i++) window.advance(8)
      window.dispatchEvent(new KeyboardEvent('keyup', {code:'ArrowUp', bubbles:true}))
    })
    await by('review').waitFor()
  }
  await reload()
  await click('open-history')
  await practise.waitFor()
  const labels = await picker.locator('option').allTextContents()
  assert.deepEqual(labels.map(label => label.split('Traffic density · ').at(-1)), ['Heavy', 'Light', 'Exercise default'])
  const [heavy, light, standard] = await picker.locator('option').evaluateAll(rows => rows.map(row => row.value))
  const grade = page.locator('.history-sample[data-drive="' + light + '"]').first()
  assert.match(await grade.getAttribute('aria-label'), /Traffic density · Light/)
  await grade.evaluate(button => button.click())
  assert.equal(await picker.inputValue(), light)
  assert.match(await practise.textContent(), /Traffic density · Light/)
  await click('history-junction')
  assert.equal(await by('exercise').inputValue(), junction)
  assert.equal(await by('exercise-condition').inputValue(), junction)
  assert.equal(await density.inputValue(), 'quiet')
  assert.equal(await by('exercise').evaluate(el => el === document.activeElement), true)
  await click('open-history')
  await practise.waitFor()
  await picker.selectOption(standard)
  assert.match(await by('history-practice').textContent(), /Traffic density · Heavy/)
  await click('history-practice')
  assert.equal(await by('exercise').inputValue(), junction)
  assert.equal(await density.inputValue(), 'busy')
  await click('open-history')
  await practise.waitFor()
  await picker.selectOption(standard)
  await click('history-junction')
  assert.equal(await density.inputValue(), '')
  assert.equal(await by('review').isVisible(), false)

  // Simulate retention and an older report in the same disposable profile.
  await page.evaluate(({heavy, light, standard}) => new Promise((resolve, reject) => {
    const open = indexedDB.open('ajovuoro')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction(['drive-reports', 'drive-replays'], 'readwrite')
      const reports = tx.objectStore('drive-reports')
      for (const key of [light, standard]) {
        const get = reports.get(key)
        get.onsuccess = () => {
          delete get.result.junctionTraffic
          reports.put(get.result)
        }
      }
      for (const key of [heavy, standard]) tx.objectStore('drive-replays').delete(key)
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => reject(tx.error)
    }
  }), {heavy, light, standard})
  await reload()
  await click('open-history')
  await practise.waitFor()
  assert.equal(await picker.locator('option').count(), 3)
  await picker.selectOption(light)
  await practise.filter({hasText:'Traffic density · Light'}).waitFor()
  await picker.selectOption(standard)
  assert.equal(await practise.isVisible(), false)
  // The trend still explains its recommendation after the recording expires.
  const finding=await by('history-evidence').locator('span').textContent()
  await by('history-evidence').press('Enter')
  assert.equal(await picker.inputValue(),heavy)
  assert.ok((await page.locator('#saved-events li:focus').textContent()).includes(finding))
  assert.equal(await by('history-backup').isVisible(),true)
  assert.equal(await by('history-replay').isVisible(), false)
  assert.match(await practise.textContent(), /Traffic density · Heavy/)
  assert.match(await by('history-practice').textContent(), /Traffic density · Heavy/)
  await click('history-junction')
  assert.equal(await by('exercise').inputValue(), junction)
  assert.equal(await density.inputValue(), 'busy')
  return {settings:3, trendSelection:true, legacy:true, expired:true}
}
