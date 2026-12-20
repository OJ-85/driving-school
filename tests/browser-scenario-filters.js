async root => {
  const context = await root.context().browser().newContext()
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact: true })
    const exercise = page.getByLabel('Valitse harjoitus', { exact: true })
    const topic = page.getByLabel('Aihe', { exact: true })
    const area = page.getByLabel('Arvioitava osa-alue', { exact: true })
    const heading = name => page.getByRole('heading', { name, exact: true }).waitFor()
    const ids = () => exercise.locator('option').evaluateAll(options => options.map(o => o.value))
    const check = (condition, message) => { if (!condition) throw new Error(message) }
    const others = 'Muiden huomioiminen'
    const anticipation = 'Liikennetilanteiden ennakointi ja hallinta'
    const self = 'Oman toiminnan hallinta'

    await exercise.waitFor()
    const all = await ids()
    await page.getByText('Suodata harjoituksia', {exact:true}).click()
    await topic.selectOption('Suojatieharjoitus')
    check((await ids()).join() === 'koivula-pedestrian,koivula-pedestrian-dusk,koivula-pedestrian-night,koivula-pedestrian-low-sun,koivula-pedestrian-fog,koivula-pedestrian-slush,koivula-pedestrian-leaves,koivula-pedestrian-snowfall,koivula-pedestrian-cold-start,koivula-running-child,koivula-stopped-at-crossing', 'Crossing topic')
    await area.selectOption(anticipation)
    check((await ids()).join() === 'koivula-pedestrian-cold-start,koivula-stopped-at-crossing', 'Combined filters')
    await exercise.selectOption('koivula-stopped-at-crossing')
    await heading('Pysähtynyt auto suojatien edessä')
    await area.selectOption(others)
    check(await exercise.inputValue() === 'koivula-stopped-at-crossing', 'Lost compatible selection')
    await button('Aloita harjoitus').click()
    await page.keyboard.press('Escape')
    await button('Palaa harjoitusvalintaan').click()
    await heading('Pysähtynyt auto suojatien edessä')

    await button('Koeajo').click()
    await heading('Lyhyt koeajo')
    await button('Skenaariot').click()
    check(await exercise.inputValue() === 'koivula-stopped-at-crossing' && await area.inputValue() === others, 'Exam return')
    await button('Opetuspolku').click()
    await page.getByLabel('Valitse oppitunti').selectOption('1')
    await heading('Ajoasento ja lähtötarkastus')
    await button('Aloita tehtävä').click()
    await button('Päätä tarkastus').click()
    // The result screen avoids recommending the current task. Progress still
    // offers practice for the weakest area, even when it is this same task.
    await button('Edistyminen').click()
    await page.locator('#history-practice').filter({hasText:'Ajoasento ja lähtötarkastus'}).click()
    check(await exercise.inputValue() === 'course-inspection', 'Recommendation excluded by filters')
    check((await ids()).length === all.length, 'Incompatible filters persisted')

    await area.selectOption(self)
    check((await ids()).sort().join() === 'asemanaukio-two-lane,course-inspection,course-safe-exit,course-technical-inspection,koivula-detour-koskela,koivula-roundabout,koivula-roundabout-first,koivula-roundabout-third,koivula-signposted-koskela,koivula-signposted-rantala,peltotie-fatigue,peltotie-passenger,peltotie-phone', 'Self-management area')
    await topic.selectOption('Risteysharjoitus')
    check(await area.inputValue() === '' && (await ids()).includes('koivula-right'), 'Topic with incompatible skill')
    await area.selectOption(anticipation)
    check((await ids()).sort().join() === 'koivula-empty,koivula-priority-road,koivula-rain-yield,koivula-snowbank-yield,koivula-stop,koivula-unsignaled-turn', 'Junction subtypes')
    await button('Tyhjennä suodattimet').click()
    check((await ids()).join() === all.join(), 'Reset lost catalog entries or order')
    const choose = page.locator('#exercise')
    await choose.selectOption('koivula-rain-yield')
    const finnish = await choose.locator('option').allTextContents()
    for (const [locale,name,title,filter,mode] of [
      ['sv','Välj övning','Väjningsplikt i regn','Filtrera övningar','Scenarier'],
      ['en','Choose an exercise','Giving way in the rain','Filter exercises','Scenarios'],
    ]) {
      await page.locator('#open-settings').click()
      await page.locator('#settings-language').selectOption(locale)
      await page.locator('#settings form[method="dialog"] button').click()
      const current = page.getByLabel(name,{exact:true})
      const options = await current.locator('option').allTextContents()
      check(options.length === all.length && options.every((label,i) => label && label !== finnish[i]), 'Missing '+locale+' exercise title')
      check(await current.inputValue() === 'koivula-rain-yield' && await page.locator('#title').innerText() === title, 'Language change lost the exercise')
      check(await page.locator('#exercise-filters summary').innerText() === filter && await page.locator('#solo-mode').innerText() === mode, 'Wrong catalogue language')
    }
    await page.locator('#exercise-topic').selectOption('Risteysharjoitus')
    const before = await choose.locator('option').evaluateAll(options => options.map(o => o.value))
    await page.locator('#open-settings').click()
    await page.locator('#settings-language').selectOption('sv')
    await page.locator('#settings form[method="dialog"] button').click()
    check(await choose.inputValue() === 'koivula-rain-yield' && await page.locator('#exercise-topic').inputValue() === 'Risteysharjoitus', 'Language change reset the filter')
    check((await choose.locator('option').evaluateAll(options => options.map(o => o.value))).join() === before.join(), 'Language change altered the matching exercises')
    await button('Starta övningen').click()
    await page.locator('#description').filter({hasText:'Väj för korsande trafik från båda hållen.'}).waitFor()
    await button('Pausa').click()
    await button('Tillbaka till övningsvalet').click()
    check(await choose.inputValue() === 'koivula-rain-yield','Leaving the paused drive lost the exercise')
    return { exercises: all.length, combined: true, launch: true, recommendation: true, reset: true, catalogueLanguages:3 }
  } finally { await context.close() }
}
