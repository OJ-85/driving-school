import assert from 'node:assert/strict'

// B-36: a shared link carries finished lessons and the latest driving test; older links hide the section.
const encode = snapshot => Buffer.from(JSON.stringify(snapshot)).toString('base64url')
export default async function teacherPath(page, base) {
  page.setDefaultTimeout(15000)
  const core = { version: 1, created: Date.UTC(2026, 11, 13, 10), drives: 2, grades: [[4], [], [3], [5, 4]], observations: [] }
  await page.goto(new URL('opettaja.html#' + encode({ ...core, lessons: { done: 5, total: 12 },
    exam: { ended: Date.UTC(2026, 11, 12, 15), kind: 'full', passed: false, attempts: 2 } }), base).href)
  await page.locator('#report-path-section').waitFor()
  assert.equal(await page.locator('#report-lessons').textContent(), 'Opetuspolun tunteja suoritettu 5/12.')
  assert.match(await page.locator('#report-exam').textContent(), /^Viimeisin täysi koeajo .* · hylätty\. Koeajoja yhteensä 2\.$/)
  if (process.env.SHARING_SHOTS) await page.locator('#report-path-section').screenshot({ path: 'output/teacher-path.png' })
  await page.goto(new URL('opettaja.html?lang=en#' + encode(core), base).href)
  await page.locator('#report').waitFor()
  assert.ok(await page.locator('#report-path-section').isHidden(), 'Older links have no path section')
  return { ok: true }
}
