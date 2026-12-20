// Resume an exam at a paired question and exercise the shared media renderer.
async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    const page = await ctx.newPage()
    const assert = (ok,message) => { if (!ok) throw Error(message) }
    const open = () => page.locator('#open-theory-exam').click()
    await page.goto(root.url())
    await open()
    await page.locator('#te-start').click()
    // Keep the generated exam valid even if these pictures were drawn in other slots.
    await page.evaluate(() => {
      const key = 'ajovuoro.theory-exam.v1'
      const exam = JSON.parse(sessionStorage.getItem(key))
      const ids = ['kuva-course-braking-wet-60','kuva-course-braking-ice-60','kuva-course-corner-snow-335']
      ids.forEach((id,i) => {
        const previous = exam.items.find(item => item.id === id)
        const target = exam.items[15+i]
        if (previous) previous.id = target.id
        target.id = id
      })
      exam.index = 15
      sessionStorage.setItem(key,JSON.stringify(exam))
    })
    await page.reload()
    await open()
    const media = page.locator('#te-media'), figures = media.locator('figure')
    const description = media.locator('#theory-description')
    await figures.nth(1).waitFor()
    const captions = await figures.locator('figcaption').allTextContents()
    assert(captions.join('/') === 'Märkä asfaltti/Kuiva asfaltti','Wrong comparison labels')
    const alts = await figures.locator('img').evaluateAll(imgs => imgs.map(img => img.alt))
    assert(await figures.locator('img').evaluateAll(imgs => imgs.length===2 && imgs.every(img=>{
      const bounds=img.getBoundingClientRect()
      return img.getAttribute('width')==='800' && img.getAttribute('height')==='600' &&
        bounds.width>0 && Math.abs(bounds.height-bounds.width*0.75)<1
    })),'Wrong dimensions for mobile comparison images')
    assert(alts[0].includes('16 km/h') && alts[1].includes('9 kilometriin tunnissa'),'Wrong wet/dry frames')
    assert(await media.evaluate(el => el.scrollWidth <= el.clientWidth + 1),'Picture pair overflows on mobile')
    const zoom=media.getByRole('button',{name:'Näytä täysikokoisena · Kuiva asfaltti'})
    await zoom.click()
    const widths=await figures.locator('img').evaluateAll(imgs=>imgs.map(img=>img.clientWidth))
    assert(widths[0]<390 && widths[1]===800,'Zoom should affect just the chosen comparison image')
    assert(await media.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Zoom changed the page width')
    await media.getByRole('button',{name:'Sovita kuva · Kuiva asfaltti'}).click()
    assert(await figures.nth(1).locator('img').evaluate(node=>node.clientWidth<390),'Pair did not fit again')
    await description.locator('summary').click()
    const text = await description.locator('p').innerText()
    assert(alts.every(alt => text.includes(alt)),'Missing description for a frame')
    await page.route('**/kuva-course-braking-snow-60-*.webp', route => route.abort())
    await page.locator('#te-next').click()
    await media.locator('#theory-description[open]').waitFor()
    const fallback = await description.locator('p').innerText()
    assert(fallback.includes('26 km/h') && fallback.includes('23 km/h'),'Incomplete ice/snow fallback')
    assert(await media.locator('img').count() === 0,'Failed comparison left a stale image')
    assert(await media.locator('#theory-picture button').count()===0,'Failed comparison left a zoom button')
    await page.locator('#te-answers input').nth(1).check()
    await page.locator('#te-next').click()
    await media.locator('img').waitFor()
    assert(await figures.count() === 0 && !await description.evaluate(el => el.open),'Comparison leaked into single picture')
    for (const card of [
      {id:'kuva-course-driver-assists-no-abs-24',prompt:'Kertooko sama nopeuslukema',exercise:'course-driver-assists'},
      {id:'kuva-course-braking-ice-50-stop',prompt:'Olisiko 65 metriä',exercise:'course-braking-ice'},
    ]) {
      await page.reload()
      await page.locator('#open-theory').click()
      await page.locator('#theory-form').waitFor()
      await page.locator('#theory-leave').click()
      await page.evaluate(id=>new Promise((resolve,reject)=>{
        const open=indexedDB.open('ajovuoro')
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result, tx=db.transaction('theory-reviews','readwrite')
          const reviews=tx.objectStore('theory-reviews')
          reviews.clear()
          reviews.put({id,step:0,dueDay:0})
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>reject(tx.error)
        }
      }),card.id)
      await page.locator('#open-theory').click()
      for(let i=0;i<3;i++){
        await page.locator('#theory-form').waitFor()
        const target=(await page.locator('#theory-question').innerText()).startsWith(card.prompt)
        await page.locator('#theory-answers input[value="0"]').check()
        await page.locator('#theory-submit').click()
        if(target) break
        if(i===2) throw Error('Due picture missing from practice round: '+card.id)
        await page.locator('#theory-next').click()
      }
      await page.locator('#theory-drive').click()
      assert(await page.locator('#exercise').inputValue()===card.exercise,'Wrong recommended drive')
      if(card.exercise==='course-driver-assists'){
        assert(!await page.locator('#assist-abs').isChecked() && await page.locator('#assist-esc').isChecked(),'Drive lost picture assists')
        await page.locator('#primary').click()
        await page.locator('#assist-instruments').filter({hasText:'ABS pois · ESC valmiina'}).waitFor()
      } else {
        assert(await page.locator('#entry-speed').inputValue()==='50','Drive lost picture entry speed')
        assert((await page.locator('#description').innerText()).includes('50 km/h'),'Briefing lost picture entry speed')
        await page.locator('#primary').click()
        await page.locator('#brake-distances').waitFor()
      }
    }
    return {pairedImages:2,mobile:true,answeredWithReferenceUnavailable:true,singlePictureRestored:true,startedWithPictureAssists:true,startedWithPictureSpeed:true}
  } finally { await ctx.close() }
}
