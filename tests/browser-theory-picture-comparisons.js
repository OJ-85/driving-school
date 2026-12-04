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
    assert(alts[0].includes('16 km/h') && alts[1].includes('9 kilometriin tunnissa'),'Wrong wet/dry frames')
    assert(await media.evaluate(el => el.scrollWidth <= el.clientWidth + 1),'Picture pair overflows on mobile')
    await description.locator('summary').click()
    const text = await description.locator('p').innerText()
    assert(alts.every(alt => text.includes(alt)),'Missing description for a frame')
    await page.route('**/kuva-course-braking-snow-60-*.webp', route => route.abort())
    await page.locator('#te-next').click()
    await media.locator('#theory-description[open]').waitFor()
    const fallback = await description.locator('p').innerText()
    assert(fallback.includes('26 km/h') && fallback.includes('23 km/h'),'Incomplete ice/snow fallback')
    assert(await media.locator('img').count() === 0,'Failed comparison left a stale image')
    await page.locator('#te-answers input').nth(1).check()
    await page.locator('#te-next').click()
    await media.locator('img').waitFor()
    assert(await figures.count() === 0 && !await description.evaluate(el => el.open),'Comparison leaked into single picture')
    return {pairedImages:2, mobile:true, answeredWithReferenceUnavailable:true, singlePictureRestored:true}
  } finally { await ctx.close() }
}
