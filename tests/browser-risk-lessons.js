// Complete both tasks of each road lesson and all four braking runs through the normal guided path.
async root => {
  const locale = await root.evaluate(() => new URL(location.href).searchParams.get('riskLanguage') || 'fi')
  const cues = {
    fi: {snow:['Väistä kartiorivi', 'Palaa omalle ajolinjalle'], corner:['Kaarteeseen', 'Suorista auto'], dusk:['Keulasta suojatiehen', 'myös suojatien kohdalla'],
      night:['havainto (F)', 'Jalankulkija havaittu'], van:['pakettiauton etureunaan', 'Pysähdys kirjattu'], snowbank:['peittää vasemman', 'Vallin ohi näkee'],
      brake:['Paina jarru pohjaan', 'Jarrutusmatka'], high:'Kaukovalot', low:'Lähivalot', instructor:'Opettaja · Tunti', speed:'Lähtönopeus', completed:'suoritettu'},
    sv: {snow:['Väj för konraden', 'Återgå till din körlinje'], corner:['till kurvan', 'Räta upp bilen'], dusk:['till övergångsstället', 'vid övergångsstället'],
      night:['den gående (Y)', 'Du har sett den gående'], van:['skåpbilens framkant', 'Stoppet registrerat'], snowbank:['skymmer sidogatan', 'förbi vallen'],
      brake:['Tryck ned bromsen helt', 'Bromssträcka'], high:'Helljus', low:'Halvljus', instructor:'Lärare · Lektion', speed:'Starthastighet', completed:'genomförd'},
    en: {snow:['Avoid the row of cones', 'Return to your original path'], corner:['to the bend', 'Straighten up'], dusk:['bumper to the crossing', 'as you reach the crossing'],
      night:['see them (Y)', 'Pedestrian spotted'], van:['front of the van', 'Stop recorded'], snowbank:['blocks your view', 'see to the left past'],
      brake:['Press the brake fully', 'Braking distance'], high:'Main beam', low:'Dipped headlights', instructor:'Instructor · Lesson', speed:'Starting speed', completed:'completed'},
  }[locale]
  const ctx = await root.context().browser().newContext()
  try {
    await ctx.addInitScript(locale => {
      if (locale !== 'fi') localStorage.setItem('ajovuoro.key-bindings', JSON.stringify({version:1, keys:{spotHazard:'KeyY'}}))
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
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

    async function drive(task) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(({task,locale,cues}) => {
        const get = id => document.getElementById(id)
        const seen = new Set(), beams = new Set()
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
        for (let t=0; t<1800 && get('review').hidden; t++) {
          const message = get('description').textContent
          if (get('description').lang !== locale) throw Error('Wrong cue language for '+task)
          for (const fragment of cues[task]) if (message.includes(fragment)) seen.add(fragment)
          if (task === 'night') beams.add(get('beam').textContent)
          switch (task) {
          case 'snow':
            hold('KeyD',t<6)
            hold('KeyA',t>=210 && t<224)
            break
          case 'corner':
            hold('ArrowDown',t<120)
            hold('ArrowUp',t>=120 && t%30<5)
            hold('KeyD',t>=326 && t<630 && t%10<6)
            break
          case 'dusk':
            hold('ArrowDown',t<450)
            hold('ArrowUp',t>=450)
            break
          case 'night':
            hold('ArrowUp',true)
            hold('KeyH',t===1 || t===590)
            hold(locale==='fi' ? 'KeyF' : 'KeyY',t===592)
            break
          case 'van':
            hold('ArrowUp',t<150 || t>=550)
            hold('ArrowDown',t>=150 && t<550)
            break
          case 'snowbank':
            hold('ArrowLeft',t<20 || t>=540 && t<560)
            hold('ArrowRight',t>=500 && t<520)
            hold('ArrowDown',t>=350 && t<840)
            hold('ArrowUp',t>=840)
            break
          case 'brake':
            hold('ArrowDown',t>=18)
            break
          }
          window.advanceFrame()
        }
        for (const code of keys) hold(code,false)
        if (seen.size !== cues[task].length) throw Error('Missing live cue for '+task+': '+cues[task].filter(text => !seen.has(text)))
        if (task==='night' && (!beams.has(cues.low) || !beams.has(cues.high))) throw Error('Missing beam indicator')
        if (!get('title').textContent.includes(cues.completed)) throw Error(task+' — '+get('title').textContent+' '+get('feedback-body').textContent)
      },{task,locale,cues})
    }

    for (const [i,task] of ['snow','corner','dusk','night','van','snowbank'].entries()) {
      if (await lesson.inputValue() !== String(17+Math.floor(i/2))) throw Error('Wrong lesson for '+task)
      await drive(task)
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
      const match = (await page.locator('#feedback-body').innerText()).match(/Jarrutusmatka nopeudesta [\d,]+ km\/h oli ([\d,]+) m/)
      if (!match) throw Error('Missing measured braking distance')
      distances.push(Number(match[1].replace(',','.')))
      if (index === 0) {
        await click('open-history')
        await page.locator('#history-drive option').filter({hasText:'20 km/h'}).first().waitFor({state:'attached'})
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
    await click('open-history')
    await page.locator('#history-stops tbody tr').nth(3).waitFor()
    await page.reload()
    await page.getByRole('button',{name:'Edistyminen',exact:true}).evaluate(node => node.click())
    const stops = page.locator('#history-stops tbody tr')
    await stops.nth(3).waitFor()
    for (const [i,row] of (await stops.all()).entries()) {
      const text = await row.locator('td').nth(1).innerText()
      if (Number(text.replace(' m','').replace(',','.')) !== distances[i]) throw Error('Archived comparison differs from the measured drive')
    }
    const rows = page.locator('#history-drive option')
    if (await rows.count() !== 10) throw Error('Missing guided drives in history')
    await page.locator('#history-replay').evaluate(node => node.click())
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    if (!(await page.locator('#title').innerText()).includes('50 km/h') || !(await page.locator('#conditions').innerText()).includes('jäinen')) throw Error('Archive lost speed or surface')
    return {language:locale,lessons:[17,18,19,20], drives:10, distances, resume:true, independent:true}
  } finally { await ctx.close() }
}
