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
    const context = await root.context().browser().newContext({viewport:{width:860,height:680},deviceScaleFactor:0.5})
    try {
      await context.addInitScript(() => {
        let clock = 0, pending = []
        window.requestAnimationFrame = fn => pending.push(fn)
        window.schoolFrame = (ticks=1) => {
          clock += ticks*1000/60 + 0.000001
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
        // Advance the fixed-step simulation in small batches. Keep the
        // graphics queue bounded on software-rendered browsers.
        const gl=document.querySelector('canvas').getContext('webgl2')
        for (let i=0; i<1800 && node('review').hidden; i+=6) {
          const speed = Number(node('speed').textContent)
          key('ArrowDown', clean && speed > 18)
          key('ArrowUp', !clean || speed < 17)
          window.schoolFrame(6)
          if(i%150===0) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
          if(gl.isContextLost()) throw Error('Lost WebGL context at the school gate')
          cues.add(node('description').textContent)
        }
        for (const code of held) key(code,false)
        return [...cues].join(' ')
      }, copy.lang === 'en')
      assert(cues.includes(copy.approach) && cues.includes(copy.children) && cues.includes('20 km/h'), 'Missing coaching')
      assert(await by('feedback-title').innerText() === copy.result && (await by('area-grades').textContent()).includes(copy.evidence), 'Wrong assessment')
      assert((await by('source').innerText()).includes(copy.law) && await by('source').getAttribute('hreflang') === (copy.lang === 'en' ? 'fi' : 'sv'), 'Wrong legal reference')
      async function measuredSpeeds(id) {
        if(copy.lang==='en') return []
        const rows=by(id).locator('li').filter({hasText:copy.speed})
        assert(await rows.count()===4,'Expected three speed limits and one school gate event')
        assert(await rows.locator('a[hreflang="sv"]').filter({hasText:'C32'}).count()===3,'Missing speed limit references')
        assert(await rows.locator('time[datetime="2026-12-19"]').count()===4,'Missing review dates')
        const gate=rows.filter({hasText:'För hög fart nära barnen'})
        assert((await gate.textContent()).includes(copy.target+' 20 km/h') && (await gate.textContent()).includes(copy.sign+' 30 km/h'),
          'The exercise target and speed limit should be separate')
        assert((await gate.locator('a').textContent()).includes('5 och 29 §'),'Missing caution reference')
        return rows.locator('p span').allTextContents()
      }
      async function guide(saved) {
        await page.setViewportSize(saved ? {width:320,height:520} : {width:1024,height:600})
        const path=id=>by(id).getAttribute('d')
        async function jump(key) {
          const button=by('junction-guide').locator('button[data-moment="'+key+'"]')
          await button.press('Enter')
          await page.evaluate(()=>window.schoolFrame())
          assert(await button.getAttribute('aria-current')==='time','Wrong marker '+key)
          assert(await by('junction-phase').evaluate(node=>{
            const box=node.getBoundingClientRect(),x=box.left+box.width/2
            const road=document.getElementById('viewport').getBoundingClientRect()
            return document.activeElement===node && road.top>=-1 && road.bottom<=innerHeight+1 &&
              [box.top+1,box.bottom-1].every(y=>document.elementFromPoint(x,y)===node)
          }),'Road and explanation should be visible at '+key)
          return Number(await by('timeline').inputValue())
        }
        async function visibleMarker(id,label) {
          const visible=await by(id).evaluate(node=>{
            const box=node.getBoundingClientRect(),road=document.getElementById('viewport').getBoundingClientRect()
            return box.width>0 && box.top>=road.top && box.bottom<=road.bottom && box.left>=road.left && box.right<=road.right &&
              [...document.querySelectorAll('#junction-caption,.location')].every(item=>{
                const other=item.getBoundingClientRect()
                return box.right<=other.left || box.left>=other.right || box.bottom<=other.top || box.top>=other.bottom
              })
          })
          assert(visible && (await by(id).textContent()).includes(label),'Missing or covered marker '+id)
        }
        const sign=await jump('sign-30')
        await visibleMarker('school-entry','30')
        assert(await by('junction-paths').isVisible() && await path('school-signs') && await path('school-range'),'Missing sign or target overlay')
        assert((await by('shared-reading').innerText()).includes(copy.sign+' 30'),'Wrong limit on entry')
        const start=await path('school-children')
        const gate=await jump('gate')
        await visibleMarker('school-target',copy.lang==='sv' ? 'Mål' : 'Target')
        await visibleMarker('school-target','20 km/h')
        await visibleMarker('school-exit','40')
        const range=await by('shared-reading').innerText()
        assert(start && start!==await path('school-children'),'The children should walk toward the kerb')
        assert(range.includes(copy.target+' 20 km/h') && range.includes(copy.sign+' 30 km/h'),'Missing target or posted limit')
        if(!saved && process.env.SCHOOL_SCREENSHOTS) {
          await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
          await page.screenshot({path:'output/school-'+copy.lang+'.png'})
        }
        if(copy.lang==='sv') {
          assert(range.includes('30 km/h (+13,2 km/h)') && range.includes('20 km/h (+23,2 km/h)'),'Mixed up the two excess speeds')
          assert(range.includes('Du har ännu inte bromsat') && !(await path('school-press-line')),'Unexpected brake press')
          assert(await jump('children-1')===gate,'Missing school gate feedback')
          const first=await jump('limit-0'),second=await jump('limit-1'),last=await jump('limit-2')
          assert(first<second && second===sign && gate<last,'Repeated speeding events mixed up')
        } else {
          assert(range.includes('Last brake press · 43.4\u00a0m before the zone') && !range.includes('(+'),'Wrong brake position at the gate')
          const braking=by('junction-guide').locator('button[data-moment^="brake-"]').first()
          await jump(await braking.getAttribute('data-moment'))
          assert(await path('school-brake') && await path('school-press-line'),'Missing brake marker')
          await visibleMarker('school-press','Brake')
          await jump('sign-30')
          await visibleMarker('school-press','Brake')
          assert(!(await path('school-brake')) && await path('school-press-line'),'Brake release erased the last press')
          assert((await by('shared-reading').innerText()).includes('26.8\u00a0m before the sign'),'Wrong brake position at sign')
        }
        const clear=await jump('clear')
        assert(!(await path('school-press-line')),'Brake comparison held after passing children')
        assert(!(await by('shared-reading').innerText()).includes(copy.target),'Target held after passing children')
        return [sign,gate,clear,await jump('sign-40')]
      }
      async function seekLandmarks() {
        const options = await by('observations').locator('option').evaluateAll(nodes => nodes.map(n => ({tick:Number(n.value), text:n.textContent})))
        const ticks = []
        for (const [label, limit, near] of [[copy.sign+' 30',30,false],[copy.gate,30,true],[copy.clear,30,false],[copy.sign+' 40',40,false]]) {
          const row = options.find(o => o.text.includes(label))
          assert(row && row.tick > (ticks.at(-1) || 0) && row.text.includes(copy.speed), 'Missing or unordered landmark '+label+' in '+JSON.stringify(options))
          await by('observations').selectOption(String(row.tick))
          assert(await by('junction-phase').evaluate(node=>node===document.activeElement),'Explanation missing after landmark selection')
          const readout = await by('timestamp').innerText()
          assert(Number(await by('timeline').inputValue()) === row.tick && readout.includes(copy.sign+' '+limit+' km/h'), 'Wrong replay frame for '+label)
          assert(readout.includes(copy.target+' 20 km/h') === near && readout.includes(row.text.slice(row.text.indexOf(copy.speed))), 'Wrong measured speed or child target at '+label)
          ticks.push(row.tick)
        }
        return ticks
      }
      await click('review')
      const readings=await measuredSpeeds('rule-events')
      if(copy.lang==='sv') assert(readings.length===4 && readings.every(t=>t.startsWith(copy.speed)),'Missing measured speeds')
      const guideTicks=await guide(false)
      const ticks = await seekLandmarks()
      assert(JSON.stringify(guideTicks)===JSON.stringify(ticks),'Replay guide and observation menu differ')
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
      await page.reload()
      await by('startup').waitFor({state:'hidden'})
      await click('open-history')
      await by('history-replay').waitFor()
      assert(JSON.stringify(await measuredSpeeds('saved-events'))===JSON.stringify(readings),'Saved speeds changed')
      await click('history-replay')
      await by('replay-tools').waitFor()
      assert(JSON.stringify(await measuredSpeeds('rule-events'))===JSON.stringify(readings),'Replayed speeds changed')
      assert(JSON.stringify(await guide(true))===JSON.stringify(ticks),'Saved guide changed')
      assert(JSON.stringify(await seekLandmarks()) === JSON.stringify(ticks), 'Saved replay changed landmark times')
      results.push({language:copy.lang, landmarks:ticks})
    } finally { await context.close() }
  }
  return results
}
