import assert from 'node:assert/strict'

// B-12: a reload after the first exam stage offers to continue from the next stage.
export default async function examResume(page, base) {
  page.setDefaultTimeout(20000)
  // Same fixed draw as browser-exam.js, so the inspection asks for the tyre check.
  await page.addInitScript(() => {
    const getRandomValues = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = array => array instanceof Uint32Array && array.length === 1 ? array.fill(0) : getRandomValues(array)
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const title = text => page.getByRole('heading', { name: text, exact: true }).waitFor()
  const openExam = async () => {
    await page.goto(base)
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling: 25})
    await button('Opetuspolku').click()
    await button('Koeajo').click()
    await title('Lyhyt koeajo')
  }
  await page.evaluate(() => localStorage.removeItem('ajovuoro.exam-in-progress')).catch(() => {})
  await openExam()
  assert.ok(await page.locator('#resume-exam').isHidden(), 'No save yet, so no resume button')
  const inspect=async()=>{
    await button('Aloita koeajo').click()
    await button('Kierrä auto ja katso renkaat').click()
    await button('Kohde on kunnossa').click()
    await page.locator('[data-cabin="finish"]').click()
    await button('Aloita osuus').waitFor()
  }
  await inspect()
  const second = await page.locator('#title').textContent()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ajovuoro.exam-in-progress') ?? 'null'))
  assert.equal(saved?.stages?.length, 1, 'The inspection stage was saved')

  // A truncated inspection is not proof the learner finished the first task.
  const store=progress=>page.evaluate(value=>localStorage.setItem('ajovuoro.exam-in-progress',JSON.stringify(value)),progress)
  const unfinished=structuredClone(saved)
  const runs=unfinished.stages[0].runs
  assert.equal(runs.at(-1).input.cabin,'finish')
  runs.pop()
  await store(unfinished)
  await openExam()
  const resume = page.locator('#resume-exam')
  await resume.click()
  await page.waitForFunction(()=>document.querySelector('#primary').textContent==='Aloita osuus' ||
    document.querySelector('#exam-resume-status')?.textContent.includes('ei voitu'))
  assert.equal(await page.locator('#title').textContent(),'Lyhyt koeajo','An unfinished inspection advanced to the road')
  await store(saved)
  await openExam()
  await resume.waitFor()
  assert.equal(await resume.textContent(), 'Jatka keskeytynyttä koeajoa (1 osuus ajettu)')
  await resume.click()
  await page.waitForFunction(() => document.getElementById('primary')?.textContent === 'Aloita osuus', null, {polling: 50})
  assert.equal(await page.locator('#title').textContent(), second)
  assert.ok(await resume.isHidden(), 'The button goes away once the exam has stages')
  // A full browser store cannot prevent continuing in this tab or wipe the older save.
  await openExam()
  const rejectNextSave=()=>page.evaluate(()=>{
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,value) {
      if(key==='ajovuoro.exam-in-progress') {
        Storage.prototype.setItem=write
        throw new DOMException('Test quota exceeded','QuotaExceededError')
      }
      return write.call(this,key,value)
    }
  })
  await rejectNextSave()
  await inspect()
  const warning=page.locator('#exam-save-warning')
  await warning.filter({hasText:'Viimeisintä osuutta ei voitu tallentaa'}).waitFor()
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('ajovuoro.exam-in-progress'))),saved)
  await button('Aloita osuus').click()
  assert.ok(await warning.isHidden())
  const readPause=()=>page.evaluate(()=>localStorage.getItem('ajovuoro.exam-in-progress'))
  const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))))
  await frames()
  await page.locator('#ask-examiner').click()
  const confirmation=page.locator('#exam-pause-saved')
  await confirmation.waitFor()
  const paused=await readPause()
  assert.ok(JSON.parse(paused).paused.runs.length)
  await openExam()
  assert.equal(await resume.textContent(),'Jatka koeajoa taukokohdasta')
  await resume.click()
  await confirmation.waitFor()
  assert.equal(await page.locator('#drive-panel').getAttribute('data-mode'),'paused')
  assert.equal(await readPause(),paused)
  await page.locator('#primary').click()
  await frames()
  await rejectNextSave()
  await page.keyboard.press('Escape')
  await warning.waitFor()
  assert.ok(await confirmation.isHidden())
  assert.equal(await readPause(),paused,'A failed pause must preserve the previous recording')
  await page.locator('#primary').click()
  await frames()
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await confirmation.waitFor()
  assert.ok(await warning.isHidden())
  assert.notEqual(await readPause(),paused)
  return { saved: saved.stages.length,truncatedBlocked:true,quotaWarning:true,paused:true,blur:true }
}
