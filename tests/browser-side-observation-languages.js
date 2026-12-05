// Exercise the twelve mirror and shoulder views through the production exam and review interfaces.
async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), field = id => page.locator('#'+id)
    const ids = [
      'kuva-tasku-peili','kuva-tasku-katve','kuva-tasku-sulkeutuva','kuva-ovi-varmistus',
      'kuva-ovi-peili','kuva-ovi-rinnalla','kuva-ovi-ohittanut','kuva-kiihdytyskaista-sivuikkuna',
      'kuva-kiihdytyskaista-jaljessa','kuva-kesaliittyma-peili','kuva-kesaliittyma-katve','kuva-kesaliittyma-ajolinja',
    ]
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

    // Make the cyclist-at-the-door question due, then answer incorrectly and follow its recommendation.
    await page.evaluate(() => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction('theory-reviews','readwrite')
        tx.objectStore('theory-reviews').put({id:'kuva-ovi-rinnalla',step:0,dueDay:0})
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    await field('open-theory').click()
    await field('theory-form').waitFor()
    for (let i=0; i<3; i++) {
      if ((await field('theory-question').innerText()).startsWith('Does the cyclist still need')) break
      if (i===2) throw Error('Due cyclist question missing')
      await field('theory-answers').locator('input').first().check()
      await field('theory-submit').click()
      await field('theory-next').click()
    }
    await field('theory-answers').getByLabel('No',{exact:true}).check()
    await field('theory-submit').click()
    await field('theory-reason').filter({hasText:'Let the whole bicycle pass.'}).waitFor()
    await field('theory-drive').click()
    if (await field('exercise').inputValue() !== 'course-safe-exit') throw Error('Incorrect recommended drive')
    await language('sv')
    await field('open-theory').click()
    await field('theory-reason').filter({hasText:'Låt hela cykeln passera.'}).waitFor()
    if (!await field('theory-answers').getByLabel('Nej',{exact:true}).isChecked()) throw Error('Lost answer on return')
    return {pictures:ids.length,locales:['sv','en'],framesVerified:24,mobile:true,feedback:true,recommendedDrive:'course-safe-exit'}
  } finally { await ctx.close() }
}
