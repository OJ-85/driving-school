import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

export default async function driveBackup(root, base) {
  const context = await root.context().browser().newContext({ viewport: { width: 390, height: 844 } })
  try {
    const page = await context.newPage()
    const field = id => page.locator('#' + id)
    const close = id => page.locator('#' + id + ' form[method="dialog"] button').first().click()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(base)
    await field('guided-mode').click()
    await field('lesson-language').selectOption('en')
    await field('lesson').selectOption('1')
    await field('primary').click()
    await page.locator('[data-cabin="finish"]').click()
    await field('feedback-title').waitFor()
    await page.getByRole('button', { name: 'Try again', exact: true }).click()
    await page.locator('[data-cabin="finish"]').click()
    await field('feedback-title').waitFor()
    await field('open-history').click()
    await field('history-replay').waitFor()
    const id = await field('history-drive').inputValue()
    await close('history')

    async function download() {
      await field('open-settings').click()
      if (!await field('data-panel').evaluate(panel => panel.open)) await page.locator('#data-panel summary').click()
      const pending = page.waitForEvent('download')
      await field('export-data').click()
      const data = await readFile(await (await pending).path(), 'utf8')
      await close('settings')
      return JSON.parse(data)
    }
    const original = await download()
    const report = original.progress['drive-reports'].find(row => row.key === id).value
    const other = original.progress['drive-reports'].find(row => row.key !== id).key
    assert.equal(report.lesson, 1)
    await field('open-history').click()
    await field('history-evidence').waitFor()
    await field('history-drive').selectOption(other)
    await page.evaluate(key => new Promise((resolve, reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction('drive-replays','readwrite')
        tx.objectStore('drive-replays').delete(key)
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }), id)
    // The recording was pruned while the recommendation was already on screen.
    await field('history-evidence').click()
    await page.locator('#saved-events li:focus').filter({hasText:'Pre-drive inspection incomplete'}).waitFor()
    assert.equal(await field('history-drive').inputValue(),id)
    await field('history-backup').waitFor()
    await close('history')
    await page.reload()
    const before = await download()
    assert.deepEqual(before.progress['drive-replays'].map(row => row.key), [other])
    await field('open-history').click()
    await field('history-backup').filter({ hasText: 'Open replay from backup' }).waitFor()
    const grades = await page.locator('#saved-grades dt').allTextContents()
    assert.equal(grades.length, 4)
    async function choose(data) {
      const picker = page.waitForEvent('filechooser')
      await field('history-backup').click()
      await (await picker).setFiles({ name: 'ajovuoro.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) })
    }
    const wrong = structuredClone(original)
    wrong.progress['drive-reports'].find(row => row.key === id).value.endedAt++
    await choose(wrong)
    await field('history-replay-status').filter({ hasText: 'No usable recording' }).waitFor()
    assert.equal(await field('history-replay').isVisible(), false)
    // Switch to the intact recording before the file read resolves.
    await page.evaluate(() => {
      const read = File.prototype.text
      File.prototype.text = async function () {
        File.prototype.text = read
        const content = await read.call(this)
        return new Promise(resolve => { window.finishRead = () => resolve(content) })
      }
    })
    await choose(original)
    await page.waitForFunction(() => !!window.finishRead)
    await field('history-drive').selectOption(other)
    await page.evaluate(() => window.finishRead())
    await field('history-replay').filter({ hasText: 'Watch saved replay' }).waitFor()
    assert.equal(await field('history-drive').inputValue(), other)
    await field('history-drive').selectOption(id)
    await field('history-backup').waitFor()
    await choose(original)
    await page.locator('#history-replay:focus').filter({ hasText: 'Watch replay from backup' }).waitFor()
    await field('history-replay-status').filter({ hasText: 'until you reload' }).waitFor()
    const event = page.locator('#saved-events button').filter({ hasText: 'Pre-drive inspection incomplete' })
    await event.click()
    await field('timeline').waitFor()
    assert.equal(await field('timeline').inputValue(), String(report.assessment.events[0].tick))
    await field('primary').click()
    await event.waitFor()
    assert.equal(await field('history-drive').inputValue(), id)
    await field('history-status').filter({ hasText: '· 2' }).waitFor()
    assert.deepEqual(await page.locator('#saved-grades dt').allTextContents(), grades)
    await field('history-evidence').click()
    await field('timeline').waitFor()
    assert.equal(await field('timeline').inputValue(), String(report.assessment.events[0].tick))
    await field('primary').click()
    await event.waitFor()
    await field('history-replay').click()
    await field('timeline').waitFor()
    await field('primary').click()
    await event.waitFor()
    await close('history')
    assert.deepEqual((await download()).progress, before.progress)
    await page.reload()
    await field('open-history').click()
    await field('history-backup').waitFor()
    assert.equal(await field('history-replay').isVisible(), false)
    assert.deepEqual(errors, [])
    return { mismatchedFileRejected: true, eventJump: true, historyUnchanged: true, expiredOnReload: true }
  } finally { await context.close() }
}
