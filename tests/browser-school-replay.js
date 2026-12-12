// Drive past the school, then seek through the same four landmarks from the result and from history.
async root => {
  const cases = [
    {lang:'sv', area:'Skolområde', title:'Förbi skolan', approach:'Hastighetsgränsen sänks till 30', children:'barn vid skolgrinden',
      result:'Respons på körningen längs Koulukatu', evidence:'Hastighetsgränsen överskreds', law:'märke C32 i bilaga 3.3',
      sign:'Hastighetsgräns', gate:'I höjd med barnen', clear:'Du har passerat barnen', target:'Övningens mål är högst', speed:'Din hastighet'},
    {lang:'en', area:'School area', title:'Passing the school', approach:'The speed limit ahead is 30', children:'Children are by the school gate',
      result:'You passed the school safely', evidence:'You followed the changing speed limits.', law:'sign C32 in Annex 3.3',
      sign:'Speed limit', gate:'Passing the children', clear:'Children passed', target:'Exercise target at most', speed:'Your speed'},
  ]
  const results = []
  for (const copy of cases) {
    const context = await root.context().browser().newContext()
    try {
      await context.addInitScript(() => {
        let clock = 0, pending = []
        window.requestAnimationFrame = fn => pending.push(fn)
        window.schoolFrame = () => {
          clock += 1000/60 + 0.000001
          const work = pending
          pending = []
          work.forEach(fn => fn(clock))
        }
      })
      const page = await context.newPage(), by = id => page.locator('#'+id)
      const click = id => by(id).evaluate(node => node.click())
      const assert = (ok, message) => { if (!ok) throw Error(copy.lang+' · '+message) }
      await page.goto(root.url())
      await by('startup').waitFor({state:'hidden'})
      await click('guided-mode')
      await by('lesson-language').selectOption(copy.lang)
      await click('solo-mode')
      await by('exercise').selectOption('koivula-school-zone')
      assert(await by('title').innerText() === copy.title && await by('environment').textContent() === copy.area, 'Wrong school briefing')
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      await click('primary')
      const cues = await page.evaluate(clean => {
        const node = id => document.getElementById(id)
        const held = new Set(), cues = new Set()
        function key(code, down) {
          if (held.has(code) === down) return
          if (down) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, bubbles:true}))
        }
        for (let i=0; i<1800 && node('review').hidden; i++) {
          const speed = Number(node('speed').textContent)
          key('ArrowDown', clean && speed > 18)
          key('ArrowUp', !clean || speed < 17)
          window.schoolFrame()
          cues.add(node('description').textContent)
        }
        for (const code of held) key(code,false)
        return [...cues].join(' ')
      }, copy.lang === 'en')
      assert(cues.includes(copy.approach) && cues.includes(copy.children) && cues.includes('20 km/h'), 'Missing coaching')
      assert(await by('feedback-title').innerText() === copy.result && (await by('area-grades').textContent()).includes(copy.evidence), 'Wrong assessment')
      assert((await by('source').innerText()).includes(copy.law) && await by('source').getAttribute('hreflang') === (copy.lang === 'en' ? 'fi' : 'sv'), 'Wrong legal reference')
      async function seekLandmarks() {
        const options = await by('observations').locator('option').evaluateAll(nodes => nodes.map(n => ({tick:Number(n.value), text:n.textContent})))
        const ticks = []
        for (const [label, limit, near] of [[copy.sign+' 30',30,false],[copy.gate,30,true],[copy.clear,30,false],[copy.sign+' 40',40,false]]) {
          const row = options.find(o => o.text.includes(label))
          assert(row && row.tick > (ticks.at(-1) || 0) && row.text.includes(copy.speed), 'Missing or unordered landmark '+label+' in '+JSON.stringify(options))
          await by('observations').selectOption(String(row.tick))
          const readout = await by('timestamp').innerText()
          assert(Number(await by('timeline').inputValue()) === row.tick && readout.includes(copy.sign+' '+limit+' km/h'), 'Wrong replay frame for '+label)
          assert(readout.includes(copy.target+' 20 km/h') === near && readout.includes(row.text.slice(row.text.indexOf(copy.speed))), 'Wrong measured speed or child target at '+label)
          ticks.push(row.tick)
        }
        return ticks
      }
      await click('review')
      const ticks = await seekLandmarks()
      await page.reload()
      await by('startup').waitFor({state:'hidden'})
      await click('open-history')
      await by('history-replay').waitFor()
      await click('history-replay')
      await by('replay-tools').waitFor()
      assert(JSON.stringify(await seekLandmarks()) === JSON.stringify(ticks), 'Saved replay changed landmark times')
      results.push({language:copy.lang, landmarks:ticks})
    } finally { await context.close() }
  }
  return results
}
