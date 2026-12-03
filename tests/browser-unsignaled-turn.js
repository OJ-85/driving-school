async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    for (const cautious of [true,false]) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-unsignaled-turn')
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      const result = await page.evaluate(cautious => {
        const get = id => document.getElementById(id), held = new Set()
        function hold(code,on) {
          if (held.has(code) === on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        let sawTurn = false
        get('primary').click()
        for (let t=0;t<1500 && get('review').hidden;t++) {
          const cue = get('description').textContent
          const turning = cue.includes('kääntyy ajolinjasi yli')
          sawTurn ||= turning
          hold('ArrowDown',cautious && turning)
          hold('ArrowUp',!cautious || t < 75 || (sawTurn && !turning))
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        return {sawTurn,finished:!get('review').hidden,title:get('feedback-title').textContent,tip:get('feedback-tip').textContent}
      },cautious)
      if (!result.sawTurn || !result.finished || !result.tip.includes('Vasemmalle kääntyvän')) throw Error(JSON.stringify(result))
      if (cautious !== (result.title === 'Risteyksen ylitys onnistui')) throw Error(result.title)
      await page.locator('#review').evaluate(node => node.click())
      const select = page.locator('#observations')
      const turn = await select.locator('option').filter({hasText:'Vastaantulija aloitti käännöksen'}).getAttribute('value')
      await select.selectOption(turn)
      if (await page.locator('#timeline').inputValue() !== turn) throw Error('Replay missed turn')
      if (cautious) {
        const brake = await select.locator('option').filter({hasText:'Ensimmäinen jarrutus'}).getAttribute('value')
        if (Number(brake) <= Number(turn)) throw Error('Brake marker before turn')
      } else {
        await page.getByRole('button',{name:/Osuma kääntyvään autoon/}).first().evaluate(node => node.click())
        if (Number(await page.locator('#timeline').inputValue()) <= Number(turn)) throw Error('Collision marker before turn')
      }
    }
    return {safeCrossing:true,collision:true,replayMarkers:true}
  } finally { await context.close() }
}
