// Upgrade an existing profile and follow one hazard question through its real calendar-day reviews.
async root => {
  const ctx = await root.context().browser().newContext({timezoneId:'Europe/Helsinki'})
  try {
    const page = await ctx.newPage(), origin = await root.evaluate(() => location.origin)
    await page.route(origin+'/former-profile',route => route.fulfill({contentType:'text/html',body:'<main></main>'}))
    await page.goto(origin+'/former-profile')
    await page.evaluate(() => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro',3)
      open.onupgradeneeded = () => {
        open.result.createObjectStore('passed-tasks')
        for (const name of ['drive-reports','drive-replays','exam-attempts']) open.result.createObjectStore(name,{keyPath:'id'})
      }
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction(['passed-tasks','exam-attempts'],'readwrite')
        tx.objectStore('passed-tasks').put(true,'teoria/turvavali')
        tx.objectStore('passed-tasks').put(true,'5/koivula-empty')
        tx.objectStore('exam-attempts').put({id:'older-exam'})
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }))
    const assert = (ok,message) => { if (!ok) throw Error(message) }
    const ids = ['riski-koulu','riski-risteys','riski-piennar','riski-iltasuojatie','riski-pakettiauto','riski-pyoratien-jatke','riski-toinen-vastaantulija','riski-juokseva-lapsi','riski-akkijarrutus','riski-vilkuton',
      'riski-pysakille','riski-pysakilta','riski-kiskot','riski-juna-oikealta','riski-junan-pera','riski-pihlajakatu-kavennus','riski-siltatie-ajolupa','riski-valonvaihdos','riski-hirvi-pientareella','riski-peura-keskiviiva','riski-poro-kaistalla','riski-ambulanssin-pera','riski-peltotie-viesti','riski-peltotie-kortti','riski-peltotie-vireys','riski-ohitus-tila','riski-ohitus-kohtaamiset','riski-puistoympyra-tulo','riski-asemakatu-ambulanssi','riski-asemakatu-vetoketju','riski-pihlajapiha-askel','riski-kauppakuja-ajolinja','riski-pyorakuja-pollarit','riski-sohjoreuna','riski-lehtijarrutus','riski-rantavayla-rinnalla','riski-rantavayla-sulkeutuva','riski-taskusta-liikkeelle','riski-pyora-ovella','riski-harjuntie-lahikaista','riski-harjuntie-kauempi','riski-lumivallin-ohi','riski-stopin-jalkeen','riski-huuruinen-lahto','riski-sumu-ajolinjalla','riski-vastavalo-keskiviiva','riski-oikealta-ohi','riski-ulkokaistan-auto','riski-pehmea-ura','riski-saderisteys-vasen']
    const words = ['Mihin muutokseen','Mikä aiheuttaa','Kuka voi','Miksi kuljettaja aloittaa','Mikä näkyvyyttä rajoittava','Kenen kulku vaarantuisi','Mitä on tarkistettava ensimmäisen','Miksi nopeutta kannattaa sovittaa','Miksi edellä ajavan jarruvalojen','Miten toimit, kun vastaantulija',
      'Miksi pidät väliä bussiin','Mitä pysäkillä seisovan bussin','Vaunun etuosa on juuri','Miksi kuljettaja jarruttaa katsottuaan','Junan keula on ohittanut','Miksi kuljettaja jää pysäköityjen','Milloin voit valmistautua ajamaan','Miksi kuljettaja päättää tässä ajossa','Miksi oikealla pientareella','Miksi kuljettaja odottaa edelleen','Mikä perustelee jarrutuksen','Ambulanssin keula on jo','Mitä kuljettaja pystyi seuraamaan','Mikä muutos liikenteessä jäi','Miksi kuljettaja käyttää levähdysaluetta','Miksi kuljettajan olisi pitänyt jättää ohitus','Mitä ensimmäisen vastaantulijan jälkeen näkyvä','Miksi kuljettaja antaa sinisen auton','Miksi kuljettaja pitää ajolinjansa oikealla','Mitä kuljettaja tarkistaa vasemman olan yli','Mitä jalankulkijan ensimmäinen askel','Miksi Kauppakujan ajo päättyi','Miten edellä olevan pyöräilijän hidastumiseen','Miksi kevätsohjoa lähestyvä','Mikä aiempi ratkaisu','Miksi kuljettaja tarkistaa liittymisvälin','Mikä teki kaistanvaihdosta','Mitä kahden vasemmalle','Milloin kuljettaja voi avata oven','Miksi kuljettaja odottaa sinisen auton','Mikä teki vasemmasta käännöksestä','Miksi kuljettajan oli tarkistettava','Mikä vaara syntyisi','Mistä tunnistat lähdön','Miksi jalankulkijaan osutaan','Mitä jalankulkijan liike kertoo','Miksi kuljettaja pysyy vielä','Miten kuljettajan olisi pitänyt toimia nähtyään','Mitä hyötyä kuljettajalle on siitä','Miksi kuljettajan olisi pitänyt hidastaa jo']
    const solution = [1,0,2,0,1,2,0,0,1,1,1,0,2,0,2,1,2,0,1,0,2,0,1,0,2,1,2,1,0,2,1,2,0,1,2,0,1,2,0,1,0,0,1,1,2,0,1,2,0,1]
    const openRound = async (tab,iso) => {
      await tab.clock.setFixedTime(new Date(iso+'T10:00:00Z'))
      await tab.goto(root.url())
      await tab.locator('#open-theory').click()
      await tab.locator('#theory-form').waitFor()
    }
    const answer = async (tab,index) => {
      await tab.locator('#theory-answers input[value="'+index+'"]').check()
      await tab.locator('#theory-submit').click()
    }
    async function find(tab,wanted) {
      for (let i=0; i<6; i++) {
        const question = await tab.locator('#theory-question').innerText()
        const pos = words.findIndex(word => question.startsWith(word))
        if (pos >= 0 && (wanted === undefined || wanted === pos)) return pos
        await answer(tab,pos < 0 ? 0 : solution[pos])
        await tab.locator('#theory-next').click()
      }
      return -1
    }
    const record = (tab,id) => tab.evaluate(id => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const request = db.transaction('theory-reviews').objectStore('theory-reviews').get(id)
        request.onsuccess = () => { db.close(); resolve(request.result ?? null) }
        request.onerror = () => { db.close(); reject(request.error) }
      }
    }),id)
    const verifyStored = async (tab,id,step,iso) => {
      const dueDay = iso ? Date.parse(iso+'T00:00:00Z')/86400000 : null
      for (let i=0; i<100; i++) {
        const item = await record(tab,id)
        if (step === null ? item === null : item?.step === step && item?.dueDay === dueDay) return
        await tab.waitForTimeout(20)
      }
      throw Error('Wrong saved review for '+id+' at step '+step)
    }

    await openRound(page,'2026-03-28')
    const pos = await find(page)
    assert(pos >= 0,'Missing hazard on first round')
    await answer(page,(solution[pos]+1)%3)
    const id = ids[pos]
    assert((await page.locator('#theory-schedule').innerText()).includes('29.3.2026'),'Missing first review date')
    await verifyStored(page,id,0,'2026-03-29')
    await openRound(page,'2026-03-28')
    assert(await find(page,pos) === -1,'Miss was shown again before due')
    await openRound(page,'2026-03-29')
    assert(await find(page,pos) === pos && (await page.locator('#theory-counter').innerText()).includes('Välikertaus'),'Due review missing')

    const second = await ctx.newPage()
    await openRound(second,'2026-03-29')
    assert(await find(second,pos) === pos,'Second tab missing due review')
    await answer(page,solution[pos])
    await answer(second,solution[pos])
    await verifyStored(second,id,1,'2026-04-01')
    await second.close()
    await openRound(page,'2026-04-01')
    assert(await find(page,pos) === pos,'Second review missing')
    await answer(page,solution[pos])
    await verifyStored(page,id,2,'2026-04-08')
    await openRound(page,'2026-04-08')
    assert(await find(page,pos) === pos,'Last review missing')
    await answer(page,solution[pos])
    assert(await page.locator('#theory-schedule').innerText() === 'Välikertaus suoritettu.','Missing graduation')
    await verifyStored(page,id,null)
    const preserved = await page.evaluate(() => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction(['passed-tasks','exam-attempts'])
        const passed = tx.objectStore('passed-tasks').getAllKeys(), exams = tx.objectStore('exam-attempts').getAllKeys()
        tx.oncomplete = () => {db.close(); resolve(passed.result.includes('teoria/turvavali') && passed.result.includes('5/koivula-empty') && exams.result.includes('older-exam'))}
        tx.onabort = () => reject(tx.error)
      }
    }))
    assert(preserved,'Version 3 history missing after upgrade')
    return {id,preserved,dates:['29.3.2026','1.4.2026','8.4.2026'],graduated:true}
  } finally { await ctx.close() }
}
