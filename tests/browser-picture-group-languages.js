// Verify a set of localized pictures through the production exam and review interfaces.
async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), field = id => page.locator('#'+id)
    const batch = await root.evaluate(() => new URL(location.href).searchParams.get('pictureBatch')) ?? 'side-observations'
    const groups = {
      'side-observations':{
        ids:[
          'kuva-tasku-peili','kuva-tasku-katve','kuva-tasku-sulkeutuva','kuva-ovi-varmistus',
          'kuva-ovi-peili','kuva-ovi-rinnalla','kuva-ovi-ohittanut','kuva-kiihdytyskaista-sivuikkuna',
          'kuva-kiihdytyskaista-jaljessa','kuva-kesaliittyma-peili','kuva-kesaliittyma-katve','kuva-kesaliittyma-ajolinja',
        ],
        review:{id:'kuva-ovi-rinnalla',prompt:'Does the cyclist still need',en:'Let the whole bicycle pass.',
          sv:'Låt hela cykeln passera.',drive:'course-safe-exit'},
      },
      'rural-junctions':{
        ids:[
          'kuva-harjuntie-vasemmalta','kuva-harjuntie-sivutien-suu','kuva-harjuntie-oma-kaista',
          'kuva-harjuntie-ensimmainen','kuva-harjuntie-oikealta','kuva-harjuntie-pieni-vali',
          'kuva-koivula-rural-right-75','kuva-koivula-rural-left-80',
        ],
        review:{id:'kuva-harjuntie-pieni-vali',prompt:'Should the driver have let the reddish-brown car',
          en:'The reddish-brown car has to brake',sv:'Den rödbruna bilen måste bromsa',drive:'koivula-rural-left'},
      },
      roundabout:{
        ids:[
          'kuva-puistoympyra-tulo','kuva-puistoympyra-rinnalla','kuva-puistoympyra-tilaa',
          'kuva-koivula-roundabout','kuva-koivula-roundabout-first-82','kuva-koivula-roundabout-third-135',
          ...[25,150,360,480,600,850,1050,1150,1240].map(tick => 'kuva-asemanaukio-two-lane-'+tick),
          'kuva-ulkokaista-peili','kuva-ulkokaista-olkatarkistus','kuva-ulkokaista-siirtyma',
        ],
        review:{id:'kuva-asemanaukio-two-lane-150',prompt:'Should you stay in the inner lane',
          en:'Stay in your lane and look for a safe gap',sv:'Håll ditt körfält och leta efter en säker lucka',drive:'asemanaukio-two-lane'},
      },
      lanes:{
        ids:[
          ...[38,164,630,852,958,1420,1730].map(tick => 'kuva-koivula-roadworks-controller-'+tick),
          ...[228,625,1098].map(tick => 'kuva-koivula-detour-koskela-'+tick),
          ...[258,386,688].map(tick => 'kuva-koivula-bus-lane-'+tick),
          ...[34,210,387].map(tick => 'kuva-koivula-zipper-'+tick),
        ],
        review:{id:'kuva-koivula-roadworks-controller-852',prompt:'Must you keep waiting',
          en:'Wait for permission to proceed',sv:'Vänta på klartecken',drive:'koivula-roadworks-controller'},
      },
    }
    const {ids,review} = groups[batch]
    const language = async locale => {
      await field('open-settings').click()
      await field('settings-language').selectOption(locale)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    await ctx.addInitScript(() => { Math.random = () => .99999 })
    await page.goto(root.url())
    await field('open-theory-exam').click()
    await field('te-start').click()
    await page.evaluate(ids => {
      const key = 'ajovuoro.theory-exam.v1', exam = JSON.parse(sessionStorage.getItem(key))
      for (const [i,id] of ids.entries()) {
        const previous = exam.items.findIndex(item => item.id === id)
        if (previous >= 0) exam.items[previous] = exam.items[15+i]
        exam.items[15+i] = {id,order:[0,1]}
      }
      exam.index = 15
      sessionStorage.setItem(key,JSON.stringify(exam))
    },ids)
    await page.reload()
    for (const locale of ['sv','en']) {
      await language(locale)
      await field('open-theory-exam').click()
      for (const [i,id] of ids.entries()) {
        await field('te-jump').selectOption(String(15+i))
        await field('te-go').click()
        const image = field('theory-picture').locator('img')
        const frame = await image.evaluate(async img => {
          await img.decode()
          return {url:img.currentSrc,alt:img.alt,width:img.naturalWidth,height:img.naturalHeight}
        })
        if (!frame.url.includes(id+'-'+locale+'-') || frame.width !== 800 || frame.height !== 600) throw Error('Wrong cockpit frame: '+id)
        if (!frame.alt || !(await field('theory-description').textContent()).includes(frame.alt)) throw Error('Wrong description: '+id)
        if (await field('te-title').getAttribute('lang') !== locale) throw Error('Wrong question language: '+id)
        if (await field('theory-picture').evaluate(node => node.scrollWidth > node.clientWidth+1)) throw Error('Picture overflow: '+id)
      }
      await field('te-leave').click()
    }

    // Answer a due question incorrectly and follow its recommendation.
    await page.evaluate(id => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction('theory-reviews','readwrite')
        tx.objectStore('theory-reviews').put({id,step:0,dueDay:0})
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }),review.id)
    await field('open-theory').click()
    await field('theory-form').waitFor()
    for (let i=0; i<3; i++) {
      if ((await field('theory-question').innerText()).startsWith(review.prompt)) break
      if (i===2) throw Error('Due question missing: '+review.id)
      await field('theory-answers').locator('input').first().check()
      await field('theory-submit').click()
      await field('theory-next').click()
    }
    await field('theory-answers').getByLabel('No',{exact:true}).check()
    await field('theory-submit').click()
    await field('theory-reason').filter({hasText:review.en}).waitFor()
    await field('theory-drive').click()
    if (await field('exercise').inputValue() !== review.drive) throw Error('Incorrect recommended drive')
    await language('sv')
    await field('open-theory').click()
    await field('theory-reason').filter({hasText:review.sv}).waitFor()
    if (!await field('theory-answers').getByLabel('Nej',{exact:true}).isChecked()) throw Error('Lost answer on return')
    return {pictures:ids.length,locales:['sv','en'],framesVerified:ids.length*2,mobile:true,feedback:true,recommendedDrive:review.drive}
  } finally { await ctx.close() }
}
