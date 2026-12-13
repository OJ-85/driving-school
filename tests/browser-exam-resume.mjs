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
  await button('Aloita koeajo').click()
  await button('Kierrä auto ja katso renkaat').click()
  await button('Kohde on kunnossa').click()
  await page.locator('[data-cabin="finish"]').click()
  await page.waitForFunction(() => document.getElementById('primary')?.textContent === 'Aloita osuus', null, {polling: 50})
  const second = await page.locator('#title').textContent()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ajovuoro.exam-in-progress') ?? 'null'))
  assert.equal(saved?.stages?.length, 1, 'The inspection stage was saved')

  await openExam()
  const resume = page.locator('#resume-exam')
  await resume.waitFor()
  assert.equal(await resume.textContent(), 'Jatka keskeytynyttä koeajoa (1 osuus ajettu)')
  await resume.click()
  await page.waitForFunction(() => document.getElementById('primary')?.textContent === 'Aloita osuus', null, {polling: 50})
  assert.equal(await page.locator('#title').textContent(), second)
  assert.ok(await resume.isHidden(), 'The button goes away once the exam has stages')
  return { saved: saved.stages.length }
}
