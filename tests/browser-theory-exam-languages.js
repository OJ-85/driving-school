// Exercise language changes during a saved attempt and the localized expiry path.
async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    const page=await ctx.newPage(), field=id=>page.locator('#'+id)
    const assert=(ok,message)=>{if(!ok) throw Error(message)}
    const changeLanguage=async code=>{
      await field('open-settings').click()
      await field('settings-language').selectOption(code)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('ajovuoro.theory-exam.v1')))
    await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'))
    await page.goto(root.url())
    await changeLanguage('sv')
    await page.getByRole('button',{name:'Övningsprov i teori',exact:true}).click()
    assert((await field('te-intro').innerText()).includes('på finska'),'Missing question language')
    await page.getByRole('button',{name:'Starta övningsprovet'}).click()
    assert(await field('te-clock').getAttribute('aria-label')==='Tid kvar','Wrong timer language')
    // Use known cards to exercise translated text, a picture pair and Finnish fallback.
    await page.evaluate(()=>{
      const key='ajovuoro.theory-exam.v1', exam=JSON.parse(sessionStorage.getItem(key))
      for(const [index,id,order] of [[0,'liikennevalo-viiva',[2,0,1]],[1,'turvavali',[2,0,1]],
        [15,'kuva-koivula-scooter-turn-186',[0,1]],[16,'kuva-course-braking-ice-50-stop',[0,1]]]){
        const previous=exam.items.findIndex(item=>item.id===id)
        if(previous>=0) exam.items[previous]=exam.items[index]
        exam.items[index]={id,order}
      }
      sessionStorage.setItem(key,JSON.stringify(exam))
    })
    await page.reload()
    await field('open-theory-exam').click()
    assert((await field('te-title').innerText()).startsWith('Ljuset är rött.'),'Wrong Swedish prompt')
    await page.getByLabel('I höjd med huvudsignalen så att jag ser den korsande trafiken.').check()
    await field('te-next').click()
    assert(await field('te-title').getAttribute('lang')==='fi','Finnish fallback has wrong language')
    await field('te-jump').selectOption('15')
    const pictures=field('theory-picture')
    await pictures.locator('figure').nth(1).waitFor()
    assert((await pictures.locator('figcaption').allTextContents()).join('/')==='Bilen står stilla/På väg mot korsningen','Wrong Swedish comparison captions')
    assert((await pictures.locator('img').nth(1).getAttribute('alt')).startsWith('Vita streckade linjer'),'Wrong Swedish reference description')
    await page.getByLabel('Ja',{exact:true}).check()
    await field('te-leave').click()
    const before=await saved()
    await changeLanguage('en')
    await page.reload()
    await page.route('**/kuva-koivula-scooter-turn-140-*.webp',route=>route.abort())
    await page.getByRole('button',{name:'Resume theory practice test'}).click()
    assert(await page.getByLabel('Yes',{exact:true}).isChecked(),'Picture answer lost')
    assert(await field('te-jump').locator('option:checked').innerText()==='16. Traffic situation picture · answered','Wrong jump label')
    assert(await field('theory-description').locator('summary').innerText()==='Description of the situation','Wrong description label')
    const description=field('theory-description').locator('p')
    await field('theory-media-status').filter({hasText:'The picture could not be loaded.'}).waitFor()
    assert(await description.getAttribute('lang')==='en' && await description.isVisible(),'Missing English fallback')
    assert((await description.innerText()).includes('Stopped. The car has stopped') &&
      (await description.innerText()).includes('On approach. White broken lines'),'Missing translated image description')
    await field('te-jump').selectOption('16')
    assert(await description.getAttribute('lang')==='fi','Untranslated picture has wrong content language')
    await field('te-jump').selectOption('0')
    assert((await field('te-title').innerText()).startsWith('The light is red.'),'Wrong resumed English question')
    assert(await page.getByLabel('Level with the main signal so I can see crossing traffic.').isChecked(),'Translated choice index lost')
    await field('te-jump').selectOption('65')
    await page.getByRole('button',{name:'Play situation',exact:true}).click()
    await page.getByRole('button',{name:'Pause',exact:true}).click()
    const after=await saved()
    assert(after.deadline===before.deadline && JSON.stringify(after.items)===JSON.stringify(before.items),'Changing language changed the saved exam')
    await page.getByRole('button',{name:'Review and submit'}).click()
    assert((await field('te-count').innerText()).includes('68/70'),'Wrong missing count')
    await page.getByRole('button',{name:'Submit test',exact:true}).click()
    assert((await field('te-end-reason').innerText()).includes('You submitted the test.'),'Wrong submission reason')
    const scores=await field('te-scores').locator('li').allTextContents()
    assert(scores.every((s,i)=>s.includes('minimum '+[11,43,4][i]) && s.endsWith('failed')),'Wrong section results')
    await field('te-mistakes').locator('summary').click()
    const first=field('te-mistakes').locator('li').first()
    assert(await first.locator('strong').getAttribute('lang')==='en' && (await first.innerText()).includes('The stop line is binding'),'Missing English explanation')
    assert((await first.locator('a').innerText()).includes('section 74 and Annex 2, point 1'),'Wrong citation')
    const pairReview=field('te-mistakes').locator('li').filter({hasText:'Does the difference between these two pictures'})
    assert((await pairReview.innerText()).includes('The rider was in the mirror on the approach.'),'Wrong picture explanation')
    assert((await pairReview.locator('a').innerText()).includes('sections 4 and 24'),'Wrong picture reference')
    const second=field('te-mistakes').locator('li').nth(1)
    assert(await second.locator('strong').getAttribute('lang')==='fi' && (await second.innerText()).includes('No answer.'),'Missing Finnish fallback')
    await field('te-again').click()
    await field('te-leave').click()
    await changeLanguage('sv')
    await page.clock.setFixedTime(new Date(after.deadline+1000))
    await page.getByRole('button',{name:'Resultat för övningsprovet i teori'}).click()
    assert((await field('te-end-reason').innerText()).includes('Tiden gick ut. Obesvarade frågor: 70/70.'),'Wrong timeout result')
    await field('te-leave').click()
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('ajovuoro')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result, tx=db.transaction('theory-reviews','readwrite')
        const reviews=tx.objectStore('theory-reviews')
        reviews.clear()
        reviews.put({id:'liikennevalo-viiva',step:0,dueDay:0})
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>reject(tx.error)
      }
    }))
    await page.getByRole('button',{name:'Teoriövning',exact:true}).click()
    for(let i=0;i<3;i++){
      await field('theory-form').waitFor()
      if((await field('theory-question').innerText()).startsWith('Ljuset är rött.')) break
      if(i===2) throw Error('Due signal question missing')
      await field('theory-answers').locator('input').first().check()
      await field('theory-submit').click()
      await field('theory-next').click()
    }
    await page.getByLabel('I höjd med huvudsignalen så att jag ser den korsande trafiken.').check()
    await page.getByRole('button',{name:'Kontrollera svaret'}).click()
    assert((await field('theory-drive-goal').innerText()).startsWith('Följ signalen'),'Missing Swedish driving goal')
    assert((await field('theory-law').getAttribute('href')).includes('/sv/'),'Wrong Swedish citation target')
    await field('theory-drive').click()
    assert(await field('exercise').inputValue()==='koivula-signals-red','Wrong suggested scenario')
    await changeLanguage('en')
    await page.getByRole('button',{name:'Resume theory practice'}).click()
    assert((await field('theory-reason').innerText()).startsWith('The stop line is binding'),'Submitted explanation did not switch language')
    assert(await page.getByLabel('Level with the main signal so I can see crossing traffic.').isChecked(),'Lost submitted practice answer')
    assert(await field('theory-submit').isHidden() && (await field('theory-schedule').innerText()).startsWith('Next review'),'Review state lost on return')
    return {translatedDrive:true,languages:['sv','en'],resumed:true,deadlinePreserved:true,submitted:true,expired:true}
  } finally {await ctx.close()}
}
