// Complete both tasks of each road lesson and all four braking runs through the normal guided path.
async root => {
  const locale = await root.evaluate(() => new URL(location.href).searchParams.get('riskLanguage') || 'fi')
  const cues = {
    fi: {snow:['Väistä kartiorivi', 'Palaa omalle ajolinjalle'], corner:['Kaarteeseen', 'Suorista auto'], dusk:['Keulasta suojatiehen', 'myös suojatien kohdalla'],
      night:['havainto (F)', 'Jalankulkija havaittu'], van:['pakettiauton etureunaan', 'Pysähdys kirjattu'],
      snowbank:{blocked:'peittää vasemman',again:'katso vasemmalle uudelleen',open:'Vallin ohi näkee',
        left:'vasen sivukatu (←)',traffic:'Seuraa liikennettä',passed:'Viimeinen auto ohitti'},
      brake:['Paina jarru pohjaan', 'Jarrutusmatka'], high:'Kaukovalot', low:'Lähivalot', instructor:'Opettaja · Tunti', speed:'Lähtönopeus', completed:'suoritettu'},
    sv: {snow:['Väj för konraden', 'Återgå till din körlinje'], corner:['till kurvan', 'Räta upp bilen'], dusk:['till övergångsstället', 'vid övergångsstället'],
      night:['den gående (Y)', 'Du har sett den gående'], van:['skåpbilens framkant', 'Stoppet registrerat'],
      snowbank:{blocked:'skymmer sidogatan',again:'titta åt vänster igen',open:'Nu kan du se',
        left:'sidogatan till vänster (←)',traffic:'Håll uppsikt över trafiken',passed:'Den sista bilen har passerat'},
      brake:['Tryck ned bromsen helt', 'Bromssträcka'], high:'Helljus', low:'Halvljus', instructor:'Lärare · Lektion', speed:'Starthastighet', completed:'genomförd'},
    en: {snow:['Avoid the row of cones', 'Return to your original path'], corner:['to the bend', 'Straighten up'], dusk:['bumper to the crossing', 'as you reach the crossing'],
      night:['see them (Y)', 'Pedestrian spotted'], van:['front of the van', 'Stop recorded'],
      snowbank:{blocked:'blocks your view of the street',again:'look left again',open:'see to the left past',
        left:'side street on your left (O)',traffic:'Watch traffic from the left and right',passed:'The last car has passed'},
      brake:['Press the brake fully', 'Braking distance'], high:'Main beam', low:'Dipped headlights', instructor:'Instructor · Lesson', speed:'Starting speed', completed:'completed'},
  }[locale]
  const ctx = await root.context().browser().newContext({viewport:{width:800,height:620}})
  try {
    await ctx.addInitScript(locale => {
      if (location.protocol === 'about:') return
      if (locale !== 'fi') {
        const keys=locale==='en' ? {spotHazard:'KeyY',lookLeft:'KeyO',lookRight:'KeyP'} : {spotHazard:'KeyY'}
        localStorage.setItem('ajovuoro.key-bindings', JSON.stringify({version:1,keys}))
      }
      let time = 0, pending = []
      // Software WebGL queues every rendered frame. Drain it now and then so the
      // accelerated clock never leaves a whole drive of GPU work in front of a reload.
      // The checks read texts and replay ticks, so the software renderer draws only every tenth frame.
      let drawn = true
      const contexts = [], getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (...args) {
        const context = getContext.apply(this, args)
        if (context && /^webgl/.test(args[0]) && !contexts.includes(context)) {
          contexts.push(context)
          for (const draw of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
            const original = context[draw]
            context[draw] = function (...values) { if (drawn) original.apply(this, values) }
          }
        }
        return context
      }
      let rendered = 0
      const drain = () => {
        drawn = ++rendered % 10 === 0
        if (rendered % 25) return
        for (const gl of contexts) if (!gl.isContextLost()) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      }
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks*1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
        drain()
      }
    },locale)
    const page = await ctx.newPage()
    await page.goto(root.url())
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const series = page.locator('#lesson-series')
    const lesson = page.locator('#lesson')
    const guided = async () => {
      await page.waitForFunction(() => document.getElementById('guided-mode').disabled === false &&
        document.getElementById('lesson').options.length > 0,null,{polling:25})
      await click('guided-mode')
    }
    await guided()
    const basicLocks = () => lesson.locator('option:disabled').evaluateAll(options => options.map(o => o.value).join(','))
    const initialLocks = await basicLocks()
    await series.selectOption('risk')
    await page.locator('#lesson-language').selectOption(locale)
    if (await lesson.inputValue() !== '17' || await lesson.locator('option:disabled').count() !== 3) throw Error('Wrong initial risk path')

    async function drive(task, missPedestrian=false) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(({task,locale,cues,missPedestrian}) => {
        const get = id => document.getElementById(id)
        const seen = new Set(), beams = new Set()
        const required = Object.values(cues[task])
        const keys = new Set()
        const hold = (code,on) => {
          if (keys.has(code) === on) return
          if (on) keys.add(code)
          else keys.delete(code)
          window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        if (!get('instructor-remark').textContent.includes(cues.instructor)) throw Error('Wrong opening caption for '+task)
        // Render at each control change, including the single-tick headlight and observation keys.
        const changes={snow:[15,260,286],corner:[326,630],night:[1,2,590,591,592,593],brake:[18]}
        for (let t=0; t<1800 && get('review').hidden;) {
          const message = get('description').textContent
          const belowLimit = Number(get('speed').textContent)<Number(get('speed-limit').textContent)-3
          if (get('description').lang !== locale) throw Error('Wrong cue language for '+task)
          for (const fragment of required) if (message.includes(fragment)) seen.add(fragment)
          if (task === 'night') beams.add(get('beam').textContent)
          switch (task) {
          case 'snow':
            hold('KeyD',t<15)
            hold('KeyA',t>=260 && t<286)
            break
          case 'corner':
            hold('ArrowDown',t<120)
            hold('ArrowUp',t>=120 && t%30<5)
            hold('KeyD',t>=326 && t<630)
            break
          case 'dusk':
            hold('ArrowDown',t<450)
            hold('ArrowUp',t>=450 && belowLimit)
            break
          case 'night':
            hold('ArrowUp',true)
            hold('KeyH',t===1 || t===590)
            hold(locale==='fi' ? 'KeyF' : 'KeyY',!missPedestrian && t===592)
            break
          case 'van':
            hold('ArrowUp',(t<150 || t>=550) && belowLimit)
            hold('ArrowDown',t>=150 && t<550)
            break
          case 'snowbank': {
            // Look too early once. After the view opens, follow the remaining
            // look keys and wait for the crossing cars instead of counting ticks.
            const clear=seen.has(cues.snowbank.passed)
            hold(locale==='en'?'KeyO':'ArrowLeft',t<20 || message.includes(locale==='en'?'(O)':'(←)'))
            hold(locale==='en'?'KeyP':'ArrowRight',message.includes(locale==='en'?'P)':'→)'))
            hold('ArrowDown',seen.has(cues.snowbank.open) && !clear)
            hold('ArrowUp',clear && belowLimit)
            break
          }
          case 'brake': {
            const strip=get('road-caption'),action=strip.querySelector('.drive-action').textContent
            if (strip.hidden || !action || !message.startsWith(action))
              throw Error('Missing braking controls during lesson 20 '+message)
            if (t===0 && !get('instructor-remark').textContent.endsWith(strip.querySelector('.caption-text').textContent))
              throw Error('Missing opening during lesson 20 '+strip.textContent)
            hold('ArrowDown',t>=18)
            break
          }
          }
          const next=changes[task]?.find(n=>n>t) ?? 1800
          const ticks=Math.min(5-t%5,next-t)
          window.advanceFrame(ticks)
          t+=ticks
        }
        for (const code of keys) hold(code,false)
        if (!missPedestrian && seen.size !== required.length) throw Error('Missing live cue for '+task+': '+required.filter(text => !seen.has(text)))
        if (task==='night' && (!beams.has(cues.low) || !beams.has(cues.high))) throw Error('Missing beam indicator')
        if (get('review').hidden || (!missPedestrian && !get('title').textContent.includes(cues.completed))) throw Error(task+' — '+get('title').textContent+' '+get('feedback-body').textContent)
      },{task,locale,cues,missPedestrian})
    }

    const historyCopy = {
      fi:['Edistyminen','Ajohistoria on tyhjä','Ajoneuvon käsittely','Jalankulkija jäi havaitsematta','Tunti 18','Tallennettua uusintaa ei voitu avata'],
      sv:['Framsteg','Körhistoriken är tom','Fordonshantering','Fotgängaren upptäcktes inte','Lektion 18','Den sparade reprisen kunde inte öppnas'],
      en:['Progress','Your drive history is empty','Vehicle handling','Pedestrian not spotted','Lesson 18','The saved replay could not be opened'],
    }[locale]
    const openHistory = async () => {
      await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
      await page.getByRole('button',{name:historyCopy[0],exact:true}).evaluate(node => node.click())
      await page.locator('#history[open]').waitFor()
    }
    const closeHistory = () => page.locator('#history .history-heading button').evaluate(node => node.click())
    await openHistory()
    await page.locator('#history-status').filter({hasText:historyCopy[1]}).waitFor()
    await closeHistory()
    let missedDrive, recordedTick, grades
    for (const [i,task] of ['snow','corner','dusk','night','van','snowbank'].entries()) {
      if (await lesson.inputValue() !== String(17+Math.floor(i/2))) throw Error('Wrong lesson for '+task)
      if (task === 'night') {
        await drive(task,true)
        await click('open-history')
        await page.locator('#saved-events button').filter({hasText:historyCopy[3]}).waitFor()
        missedDrive = await page.locator('#history-drive').inputValue()
        await closeHistory()
        for (const [language,title] of [['fi','Jalankulkija jäi havaitsematta'],['sv','Fotgängaren upptäcktes inte'],['en','Pedestrian not spotted']]) {
          await page.locator('#lesson-language').selectOption(language)
          const nextGrades = await page.locator('#area-grades strong').allTextContents()
          if (grades && grades.join() !== nextGrades.join()) throw Error('Night grades changed with language')
          grades = nextGrades
          await click('review')
          await page.locator('#rule-events').getByRole('button',{name:new RegExp(title)}).evaluate(node=>node.click())
          const tick = Number(await page.locator('#timeline').inputValue())
          if (!tick || (recordedTick !== undefined && tick !== recordedTick)) throw Error('Night replay moved in '+language)
          recordedTick = tick
          await click('primary')
        }
        await page.locator('#lesson-language').selectOption(locale)
      }
      await drive(task)
      const success = {
        fi:['Ohitit kartiorivin','Ajoit oikean kaarteen','Jalankulkija pääsi','Havaitsit jalankulkijan','Pysähdyit pakettiauton','Tarkistit vasemman sivukadun'],
        sv:['Du passerade konraden','Du höll dig i körfältet','Fotgängaren kunde','Du såg fotgängaren','Du stannade bredvid skåpbilen','Du kontrollerade sidogatan'],
        en:['You cleared the row of cones','You stayed in your lane','The pedestrian crossed','You spotted the pedestrian','You stopped beside the van','You checked the side street'],
      }
      if (!(await page.locator('#feedback-body').textContent()).includes(success[locale][i])) throw Error('Wrong feedback for '+task)
      if (task === 'snow' || task === 'corner') {
        const tip = await page.locator('#feedback-tip').textContent()
        if (!/\d km\/h/.test(tip) || (task === 'snow' && !/\d m\b/.test(tip))) throw Error('Missing steering or entry measurement: '+tip)
      }
      await click('continue-lesson')
    }
    const distances = []
    for (const [index,speed] of [20,50,20,50].entries()) {
      if (await lesson.inputValue() !== '20' || !(await page.locator('#description').innerText()).includes(cues.speed+' '+speed+' km/h')) throw Error('Wrong guided braking setup')
      const language = page.locator('#lesson-language')
      for (const [locale, prefix] of [['sv','Starthastighet'],['en','Starting speed']]) {
        await language.selectOption(locale)
        const brief = await page.locator('#description').innerText()
        if (!brief.startsWith(prefix+' '+speed+' km/h. ') || brief.match(/km\/h/g)?.length !== 1) throw Error('Wrong translated starting speed: '+brief)
      }
      await language.selectOption(locale)
      await drive('brake')
      const selector = page.locator('#comparison-speed')
      await selector.selectOption('80')
      const delay = page.locator('#comparison-reaction')
      await delay.selectOption('1.5')
      let measured, totals
      for (const language of ['fi','sv','en']) {
        await page.locator('#lesson-language').selectOption(language)
        const text = await page.locator('#feedback-body').innerText()
        const values = [...text.matchAll(/([\d]+[.,][\d]+) (?:km\/h|m)\b/g)].map(match=>Number(match[1].replace(',','.')))
        const expected = {fi:'Jarrutusmatka nopeudesta',sv:'Bromssträckan från',en:'Braking from'}[language]
        if (!text.includes(expected) || values.length !== 3 || (measured && measured.join() !== values.join())) throw Error('Missing or changed braking measurements: '+text)
        measured = values
        if (await selector.inputValue() !== '80') throw Error('Comparison speed changed with language')
        if (await delay.inputValue() !== '1.5') throw Error('Reaction time changed with language')
        const rows = await page.locator('#stopping-distances strong').allTextContents()
        const names = {fi:['Kuiva asfaltti','Märkä asfaltti','Lumi','Jää'],sv:['Torr asfalt','Våt asfalt','Snö','Is'],en:['Dry asphalt','Wet asphalt','Snow','Ice']}[language]
        const next = rows.map((row,i)=>{
          if (!row.startsWith(names[i]+' · ')) throw Error('Wrong comparison surface: '+row)
          return Number(row.split(' · ')[1].replace(' m','').replace(',','.'))
        })
        if (next.length !== 4 || !(next[3]>next[0]) || (totals && totals.join()!==next.join())) throw Error('Comparison totals changed')
        totals = next
      }
      await page.locator('#lesson-language').selectOption(locale)
      distances.push(measured[2])
      if (index === 0) {
        await click('open-history')
        await page.locator('#history-drive option').filter({hasText:'20 km/h'}).first().waitFor({state:'attached'})
        const historyRow = page.locator('#history-stops tbody tr').first()
        const surface = {fi:'Kuiva asfaltti',sv:'Torr asfalt',en:'Dry asphalt'}[locale]
        const savedDistance = Number((await historyRow.locator('td').nth(1).textContent()).replace(' m','').replace(',','.'))
        if (!(await historyRow.locator('th').textContent()).includes(surface) || savedDistance !== distances[0]) throw Error('Wrong saved braking comparison')
        await page.reload()
        await guided()
        if (await series.inputValue() !== 'risk') throw Error('Lost module after reload')
      } else if (index<3) await click('continue-lesson')
    }
    if (!(distances[1]>distances[0] && distances[2]>distances[0] && distances[3]>distances[1] && distances[3]>distances[2])) throw Error('Braking configurations did not affect distance')
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-access').filter({hasText:'Suoritettuja tunteja 4/4'}).waitFor()
    if (await page.locator('#continue-lesson').isVisible()) throw Error('Unexpected fifth lesson')
    await series.selectOption('basic')
    if (await lesson.inputValue() !== '1' || await basicLocks() !== initialLocks) throw Error('Risk passes credited to the basic path')
    await page.locator('#lesson-access').filter({hasText:'Suoritettuja tunteja 0/16'}).waitFor()
    await page.locator('#lesson-language').selectOption(locale)
    await click('open-history')
    await page.locator('#history-stops tbody tr').nth(3).waitFor()
    await page.reload()
    await openHistory()
    const stops = page.locator('#history-stops tbody tr')
    await stops.nth(3).waitFor()
    const viewport = page.viewportSize()
    await page.setViewportSize({width:320,height:640})
    const fits = await page.locator('#history').evaluate(dialog => {
      const bounds = dialog.getBoundingClientRect()
      const table = dialog.querySelector('#history-stops table').getBoundingClientRect()
      // Firefox rounds adjoining grid edges independently. Check the actual
      // labels and measurements, including text that spills outside a cell.
      const textBox = cell => {
        const range = document.createRange()
        range.selectNodeContents(cell)
        return range.getBoundingClientRect()
      }
      return table.left > bounds.left && table.right < bounds.right && dialog.scrollWidth <= dialog.clientWidth &&
        [...dialog.querySelectorAll('#history-stops tbody tr')].every(row => {
          const boxes = [...row.cells].map(textBox)
          const [name, before, braking, total] = boxes
          return boxes.every(box => box.width>0 && box.height>0 && box.left>=table.left && box.right<=table.right) &&
            name.bottom <= Math.min(before.top, braking.top, total.top) && before.right <= braking.left && braking.right <= total.left
        })
    })
    if (!fits) throw Error('Stopping distances require horizontal scrolling or overlap')
    await page.setViewportSize(viewport)
    for (const [i,row] of (await stops.all()).entries()) {
      const text = await row.locator('td').nth(1).innerText()
      if (Number(text.replace(' m','').replace(',','.')) !== distances[i]) throw Error('Archived comparison differs from the measured drive')
    }
    const rows = page.locator('#history-drive option')
    if (await rows.count() !== 11) throw Error('Missing guided drives in history')
    await page.locator('#history-replay').evaluate(node => node.click())
    const archived = {
      fi:['Tallennettu uusinta','Palaa edistymiseen','Jalankulkija jäi havaitsematta','Toista','Ajon aikajana'],
      sv:['Sparad repris','Tillbaka till framstegen','Fotgängaren upptäcktes inte','Spela upp','Körningens tidslinje'],
      en:['Saved replay','Return to progress','Pedestrian not spotted','Play','Drive timeline'],
    }[locale]
    await page.locator('#stage').filter({hasText:archived[0]}).waitFor()
    const heading = await page.locator('#title').innerText()
    if (!heading.includes('50 km/h') || (locale === 'en' && !heading.includes('Braking distance on ice')) ||
      (locale === 'sv' && !heading.includes('Bromssträcka på is'))) throw Error('Archive lost speed or translated surface')
    await click('primary')
    await page.locator('#history-content').waitFor()
    await page.locator('#history-trends th').filter({hasText:historyCopy[2]}).waitFor()
    const trend = page.locator('#history-trends button').first()
    await trend.evaluate(button => button.click())
    if (await page.locator('#history-drive').inputValue() !== await trend.getAttribute('data-drive')) throw Error('Trend opened a different drive')
    await page.locator('#history-drive').selectOption(missedDrive)
    await page.locator('#history-outcome').filter({hasText:historyCopy[4]}).waitFor()
    const savedEvent = page.locator('#saved-events button').filter({hasText:historyCopy[3]})
    await savedEvent.waitFor()
    const originalGrades = await page.locator('#saved-grades dt').allTextContents()
    if (originalGrades.map(text => text.match(/\d\/5/)?.[0] ?? '–').join() !== grades.join()) throw Error('History grades differ from original')
    await savedEvent.evaluate(node => node.click())
    await page.locator('#stage').filter({hasText:archived[0]}).waitFor()
    if (Number(await page.locator('#timeline').inputValue()) !== recordedTick) throw Error('Saved event opened at the wrong tick')
    if ((await page.locator('#area-grades strong').allTextContents()).join() !== grades.join()) throw Error('Saved grades changed')
    if (!(await page.locator('#rule-events').textContent()).includes(archived[2])) throw Error('Wrong saved event language')
    if (await page.locator('#primary').textContent() !== archived[1] || await page.locator('#play').textContent() !== archived[3] ||
      await page.locator('label[for="timeline"]').textContent() !== archived[4]) throw Error('Wrong archived controls')
    await click('primary')
    await page.locator('#history-content').waitFor()
    if (await page.locator('#history-drive').inputValue() !== missedDrive) throw Error('Lost selection on return')
    // Keep saved finding titles when this disposable profile loses the recording.
    await page.evaluate(id => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('drive-replays','readwrite')
        tx.objectStore('drive-replays').delete(id)
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }),missedDrive)
    await page.reload()
    await openHistory()
    await page.locator('#history-content').waitFor()
    await page.locator('#history-drive').selectOption(missedDrive)
    await page.locator('#saved-events span[lang="'+locale+'"]').filter({hasText:archived[2]}).waitFor()
    await page.locator('#saved-grades dd[lang="'+locale+'"]').filter({hasText:archived[2]}).waitFor()
    await page.locator('#history-replay-status').filter({hasText:historyCopy[5]}).waitFor()
    await page.locator('#history-status').filter({hasText:'· 11'}).waitFor()
    if (await page.locator('#history-replay').isVisible() || await page.locator('#saved-events button').count()) throw Error('Missing recording offered as playable')
    if ((await page.locator('#saved-grades dt').allTextContents()).join() !== originalGrades.join()) throw Error('Report-only grades changed')
    return {language:locale,lessons:[17,18,19,20], drives:11, distances, missedSighting:true, resume:true, independent:true, savedReports:true, reportOnly:true}
  } finally { await ctx.close() }
}
