import assert from 'node:assert/strict'
import {visibleExplanation} from './browser-junction-guide.mjs'

export default async function touchExample(root,base) {
  const browser=root.context().browser()
  const context=await browser.newContext({hasTouch:true,viewport:{width:360,height:780},serviceWorkers:'block'})
  try {
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    const by=id=>page.locator('#'+id)
    const tap=id=>by(id).tap({timeout:10000})
    const example=by('touch-example')
    let requests=0
    await context.route('**/assets/rapier-*.js',route=>{
      requests++
      return requests===1 ? route.abort('failed') : route.continue()
    })
    await page.goto(base)
    await example.waitFor()
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/touch-start.png'})
    assert.equal(requests,0,'The example should not add to the first download')
    assert.ok(await by('primary').isHidden())
    await tap('touch-example')
    await by('example-status').filter({hasText:'Yritä uudelleen'}).waitFor({timeout:10000})
    assert.ok(await example.isEnabled())
    assert.ok(await by('replay-tools').isHidden())
    for(const [language,label,title,exit,car] of [
      ['fi','Katso esimerkkiajo risteyksessä','Esimerkkiajo','Sulje esimerkkiajo','Keltainen auto'],
      ['sv','Se ett exempel i en korsning','Exempelkörning','Stäng exempelkörningen','Den gula bilen'],
      ['en','Watch an example at a junction','Example drive','Close example drive','Yellow car'],
    ]) {
      if(language!=='fi') {
        await tap('open-settings')
        await by('settings-language').selectOption(language)
        await page.locator('#settings form[method=dialog] button').tap()
        await by('exercise').selectOption('koivula-narrow-priority')
      }
      const selected=await by('exercise').inputValue()
      const heading=await by('title').textContent()
      assert.equal(await example.textContent(),label)
      await tap('touch-example')
      await by('replay-tools').waitFor({timeout:10000})
      assert.equal(await by('title').textContent(),title)
      assert.equal(await by('primary').textContent(),exit)
      assert.equal(await by('replay-tools').getAttribute('lang'),language)
      assert.equal(await by('timeline').inputValue(),'0')
      assert.equal(await by('own-car-label').textContent(),car)
      assert.ok((await by('shared-reading').textContent()).startsWith(car+' · '))
      assert.ok(await by('retry-start').isHidden())
      assert.ok(await example.isHidden())
      if(process.env.ROUTE_SCREENSHOTS && language==='fi') await page.screenshot({path:'output/touch-preview.png'})
      await tap('next-moment')
      assert.equal(await by('timeline').inputValue(),'1')
      assert.match(await by('moment-status').textContent(),/0[,.]02 s/)
      await tap('next-moment')
      assert.equal(await by('timeline').inputValue(),'31')
      await tap('previous-moment')
      assert.equal(await by('timeline').inputValue(),'1')
      await tap('jump')
      assert.equal(await by('timeline').inputValue(),'217')
      await visibleExplanation(page)
      const advice={fi:'oikealta tuleva pääsee ensin',sv:'bilen från höger köra först',en:'car from the right go first'}
      assert.ok((await by('junction-phase').textContent()).includes(advice[language]))
      await page.locator('button[data-moment=collision]').tap()
      assert.equal(await by('timeline').inputValue(),'239')
      await visibleExplanation(page)
      await tap('compare-junction')
      assert.equal(await by('compare-junction').textContent(),{fi:'Takaisin esimerkkivirheeseen',sv:'Tillbaka till misstaget',en:'Back to the example mistake'}[language])
      assert.ok(await by('feedback').isHidden())
      assert.ok(await by('replay-tools').evaluate(node=>node.scrollWidth<=node.clientWidth))
      assert.equal(await page.locator('[data-moment=collision]').count(),0)
      if(process.env.ROUTE_SCREENSHOTS && language==='fi') await page.screenshot({path:'output/touch-comparison.png'})
      await tap('compare-junction')
      assert.equal(await by('timeline').inputValue(),'239')
      assert.equal(await by('title').textContent(),title)
      await tap('camera')
      await by('junction-paths').waitFor({state:'hidden'})
      await tap('primary')
      assert.equal(await by('drive-panel').getAttribute('data-mode'),'ready')
      assert.equal(await by('title').textContent(),heading)
      assert.equal(await by('exercise').inputValue(),selected)
      assert.ok(await by('feedback').isHidden())
      assert.ok(await by('primary').isHidden())
      assert.equal(await page.evaluate(()=>document.activeElement.id),'touch-example')
    }
    await tap('open-history')
    await by('history-status').filter({hasText:'Your drive history is empty'}).waitFor()
    assert.deepEqual(errors,[])
    assert.equal(requests,2,'Retry the failed script once and reuse it across languages')
    return {languages:3,collision:239,requests}
  } finally { await context.close() }
}
