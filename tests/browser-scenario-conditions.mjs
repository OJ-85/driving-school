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
  const junctions = ['koivula-yield', 'koivula-rain-yield', 'koivula-snowbank-yield']
  await pick.selectOption(junctions[0])
  assert.deepEqual(await options(), junctions)
  const traffic = field('traffic-density')
  for (const density of ['', 'quiet', 'busy']) {
    await traffic.selectOption(density)
    for (const id of junctions) {
      await conditions.selectOption(id)
      assert.equal(await pick.inputValue(), id)
      assert.equal(await traffic.inputValue(), density)
      assert.equal(await field('title').textContent(), await pick.locator('option:checked').textContent())
      assert.ok((await conditions.locator('option:checked').textContent()).startsWith(await field('conditions').textContent()))
    }
  }
  assert.match(await conditions.locator('option:checked').textContent(), /snowbank/)
  await field('exercise-area').selectOption('Liikennetilanteiden ennakointi ja hallinta')
  assert.deepEqual(await options(), junctions.slice(1))
  await conditions.selectOption(junctions[1])
  assert.equal(await traffic.inputValue(), 'busy')
  await field('clear-filters').click()
  assert.deepEqual(await options(), junctions)
  await field('exercise-pack').selectOption('finland')
  await pick.selectOption(junctions[2])
  assert.deepEqual(await options(), [junctions[2]])
  assert.equal(await conditions.isVisible(), false)
  await field('exercise-pack').selectOption('')
  await pick.selectOption('koivula-stop')
  assert.equal(await conditions.isVisible(), false)
  assert.equal(await traffic.inputValue(), 'busy')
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
  const surfaces = {
    braking: ['dry', 'wet', 'snow', 'ice'],
    avoidance: ['dry', 'snow', 'ice'],
    corner: ['dry', 'snow', 'ice', 'ruts'],
  }
  for (const [task, names] of Object.entries(surfaces)) {
    const ids = names.map(name => 'course-' + task + '-' + name)
    await pick.selectOption(ids[0])
    assert.deepEqual(await options(), ids)
    assert.equal(new Set(await conditions.locator('option').allTextContents()).size, names.length)
    if (task === 'braking') await field('entry-speed').selectOption('50')
    for (const id of ids) {
      await conditions.selectOption(id)
      assert.equal(await pick.inputValue(), id)
      assert.equal(await field('conditions').textContent(), await conditions.locator('option:checked').textContent())
      assert.equal(await field('entry-speed').isVisible(), task === 'braking')
      if (task === 'braking') {
        assert.equal(await field('entry-speed').inputValue(), '50')
        assert.match(await field('description').textContent(), /50 km\/h/)
      }
    }
  }
  await pick.selectOption('course-driver-assists')
  assert.equal(await conditions.isVisible(), false)
  assert.equal(await field('assist-options').isVisible(), true)
  await pick.selectOption('course-braking-ice')
  await field('exercise-pack').selectOption('finland')
  assert.deepEqual(await options(), ['course-braking-ice'])
  assert.equal(await conditions.isVisible(), false)
  await field('exercise-pack').selectOption('')
  assert.equal(await conditions.inputValue(), 'course-braking-ice')
  await field('guided-mode').click()
  assert.equal(await conditions.isVisible(), false)
  return { crossingVariants: choices.length, courseVariants: Object.values(surfaces).flat().length, junctionCombinations: 9, languages: 3, packs: 2 }
}
