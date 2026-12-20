import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Use a real report and a real compressed replay in a disposable profile.
export default async function driveRestore(page,base) {
  const field=id=>page.locator('#'+id)
  const reports='drive-reports', replays='drive-replays'
  const close=id=>page.locator('#'+id+' form[method="dialog"] button').first().click()
  async function download() {
    const pending=page.waitForEvent('download')
    await field('export-data').click()
    return JSON.parse(await readFile(await (await pending).path(),'utf8'))
  }
  async function restore(file,valid) {
    const choosing=page.waitForEvent('filechooser')
    await field('import-data').click()
    const reload=valid && page.waitForEvent('domcontentloaded')
    await (await choosing).setFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))})
    if(reload) await reload
    const receipt=field('data-status').filter({hasText:/Tiedot tuotiin|Ajohistoriaa ei tuotu/})
    await receipt.waitFor({timeout:8000})
    assert.match(await receipt.textContent(),valid ? /Tiedot tuotiin/ : /Ajohistoriaa ei tuotu/)
  }
  await page.goto(base)
  await field('guided-mode').click()
  await field('lesson').selectOption('1')
  await field('primary').click()
  await page.locator('[data-cabin="finish"]').click()
  await field('feedback-title').waitFor()
  await field('history-save-status').waitFor({state:'hidden'})
  await field('open-settings').click()
  await field('settings-language').selectOption('fi')
  await page.locator('#data-panel summary').click()
  const original=await download()
  const first=original.progress[reports][0]
  assert.equal(first.value.lesson,1)
  assert.equal(original.progress[replays][0].key,first.key)

  // A second copy must not replace the local recording or its feedback.
  const second=structuredClone(original)
  second.progress[reports][0].value.title='Older title'
  second.progress[replays][0].value.seed++
  await restore(second,true)
  assert.deepEqual((await download()).progress,original.progress)
  for(const damage of [
    rows=>{rows[reports][0].value.assessment.scores[0].grade=8},
    rows=>{delete rows[reports][0].value.assessment},
    rows=>{rows[reports][0].value.endedAt++},
    rows=>{rows[replays][0].value.runs[0].ticks++},
    rows=>{rows[replays][0].value.runs[0].input.look=42},
    rows=>{rows[replays].push(rows[replays][0])},
    rows=>{rows[reports]=[]},
  ]) {
    const altered=structuredClone(original)
    altered.progress['passed-tasks'].push({key:'bad-import',value:true})
    altered.preferences['ajovuoro.briefing-language']='en'
    damage(altered.progress)
    await restore(altered,false)
    if(!altered.progress[reports].length) {
      for (const [locale,message] of [['sv','Körhistoriken importerades inte'],['en','Drive history could not be imported'],['fi','Ajohistoriaa ei tuotu']]) {
        await field('settings-language').selectOption(locale)
        assert.ok((await field('data-status').textContent()).includes(message))
      }
    }
    const result=await download()
    assert.deepEqual(result.progress,original.progress)
    assert.deepEqual(result.preferences,original.preferences)
  }

  // Older exports may contain only a written report with fewer assessment areas.
  const legacy=structuredClone(original)
  const other=legacy.progress[reports][0]
  other.key=other.value.id='a'.repeat(32)
  other.value.endedAt--
  other.value.assessment.scores.shift()
  legacy.progress[replays]=[]
  await restore(legacy,true)
  const partial=await download()
  assert.equal(partial.progress[reports].length,2)
  assert.deepEqual(partial.progress[replays],original.progress[replays])
  await close('settings')
  await field('open-history').click()
  await field('history-drive').selectOption(other.key)
  assert.equal(await field('history-replay').isHidden(),true)
  assert.equal(await page.locator('#saved-grades dt').count(),4)
  await close('history')
  await field('open-settings').click()
  if(!await field('data-panel').evaluate(panel=>panel.open)) await page.locator('#data-panel summary').click()

  // The missing recording can be restored without replacing the original local feedback.
  const complete=structuredClone(original)
  complete.progress[reports][0].key=complete.progress[reports][0].value.id=other.key
  complete.progress[reports][0].value.endedAt=other.value.endedAt
  complete.progress[replays][0].key=other.key
  await restore(complete,true)
  const recovered=await download()
  assert.deepEqual(recovered.progress[reports],partial.progress[reports])
  assert.equal(recovered.progress[replays].length,2)
  await close('settings')
  await field('open-history').click()
  await field('history-drive').selectOption(other.key)
  await field('history-replay').click()
  await field('replay-tools').waitFor()
  assert.equal(Number(await field('timeline').getAttribute('max')),first.value.ticks)
  return {rejected:7,unchanged:true,legacy:true,recovered:true,languages:3}
}
