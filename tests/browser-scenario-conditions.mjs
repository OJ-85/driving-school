import assert from 'node:assert/strict'

export default async function scenarioConditions(page, base) {
  const field = id => page.locator('#' + id)
  const pick = field('exercise')
  const conditions = field('exercise-condition')
  const options = () => conditions.locator('option').evaluateAll(rows => rows.map(row => row.value))
  const pedestrian = 'koivula-pedestrian'
  await page.goto(base)
  await pick.selectOption(pedestrian)
  const choices = ['', '-dusk', '-night', '-low-sun', '-fog', '-slush', '-leaves', '-snowfall'].map(suffix => pedestrian + suffix)
  assert.deepEqual(await options(), choices)
  await page.locator('#exercise-filters summary').click()
  await field('exercise-topic').selectOption('Suojatieharjoitus')
  await field('exercise-area').selectOption('Muiden huomioiminen')
  const count = await field('filter-count').textContent()
  for (const id of choices) {
    await conditions.selectOption(id)
    assert.equal(await pick.inputValue(), id)
    assert.equal(await field('title').textContent(), await pick.locator('option:checked').textContent())
    assert.equal(await field('conditions').textContent(), await conditions.locator('option:checked').textContent())
    assert.equal(await field('filter-count').textContent(), count)
  }
  for (const [language, label, snow] of [['sv', 'Förhållanden', 'snöfall'], ['en', 'Conditions', 'snowfall']]) {
    await field('open-settings').click()
    await field('settings-language').selectOption(language)
    await page.locator('#settings form[method="dialog"] button').click()
    assert.equal(await page.getByLabel(label, { exact: true }).inputValue(), pedestrian + '-snowfall')
    assert.ok((await conditions.locator('option:checked').textContent()).includes(snow))
    assert.equal(await field('exercise-area').inputValue(), 'Muiden huomioiminen')
  }
  await field('clear-filters').click()
  for (const id of ['koivula-running-child', 'koivula-stopped-at-crossing', pedestrian + '-cold-start']) {
    await pick.selectOption(id)
    assert.equal(await conditions.isVisible(), false)
  }
  await pick.selectOption(pedestrian + '-snowfall')
  await field('exercise-pack').selectOption('finland')
  assert.equal(await pick.inputValue(), pedestrian + '-snowfall')
  assert.equal(await conditions.isVisible(), false)
  assert.deepEqual(await options(), [pedestrian + '-snowfall'])
  assert.match(await field('pack-source').getAttribute('href'), /#sec_27$/)
  await field('exercise-pack').selectOption('crossing')
  assert.equal(await conditions.isVisible(), false)
  assert.deepEqual(await options(), [pedestrian])
  await field('exercise-pack').selectOption('')
  assert.deepEqual(await options(), choices)
  await field('guided-mode').click()
  assert.equal(await conditions.isVisible(), false)
  return { crossingVariants: choices.length, languages: 3, packs: 2 }
}
