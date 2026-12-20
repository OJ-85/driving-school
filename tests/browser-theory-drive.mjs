import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'

// A previous custom density must not replace the vehicles shown in the question.
export default async function theoryDrive(root,base) {
  const context = await root.context().browser().newContext({serviceWorkers:'block'})
  try {
    const page = await context.newPage()
    const {ready,by,click,text} = await replayBrowser(page)
    const url = new URL(base)
    url.searchParams.set('debug','1')
    const key = 'ajovuoro.theory-exam.v1'
    await page.goto(url.href)
    await ready()
    await click('open-theory-exam')
    await by('te-start').waitFor()
    await click('te-start')
    await by('te-questions').waitFor()
    const cards = [
      ['kuva-koivula-yield','koivula-yield',85],
      ['kuva-torikatu-lahtomerkki','koivula-bus-departure',1000],
      ['kuva-ratatie-oikea-nakyma','koivula-railway-train',86],
      ['kuva-ratatie-vaunut','koivula-railway-train',85],
    ]
    await page.evaluate(({key,cards})=>{
      const exam = JSON.parse(sessionStorage.getItem(key))
      cards.forEach(([id],i)=>{
        const previous = exam.items.findIndex(item=>item.id===id)
        if (previous>=0) exam.items[previous] = exam.items[15+i]
        exam.items[15+i] = {id,order:[0,1]}
      })
      exam.ended = 'submitted'
      sessionStorage.setItem(key,JSON.stringify(exam))
    },{key,cards})
    await page.reload()
    await ready()
    await click('solo-mode')
    await by('developer-extent').selectOption('network')
    await by('exercise').selectOption('koivula-yield')
    const actors = async () => {
      await page.evaluate(()=>window.advance())
      return text('developer-traffic')
    }
    const original = await actors()
    assert.equal(original.split('\n').length,4)
    await by('traffic-density').selectOption('quiet')
    assert.equal((await actors()).split('\n').length,2)
    await click('open-theory-exam')
    await by('te-result').waitFor()
    await by('te-mistakes').locator('summary').evaluate(node=>node.click())
    for (const [i,[id,exercise,seed]] of cards.entries()) {
      await by('te-mistakes').locator('button[data-index="'+(15+i)+'"]').evaluate(node=>node.click())
      await by('theory-picture').locator('img').first().waitFor()
      const prompt = await text('te-title')
      await click('te-review-drive')
      assert.equal(await by('exercise').inputValue(),exercise)
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      const traffic = await actors()
      if (i===0) {
        assert.equal(traffic,original,'The picture drive must restore the original four cars')
        assert.equal(await by('traffic-density').inputValue(),'')
      }
      assert.ok((await text('developer-frame')).startsWith(exercise+' · siemen '+seed+' · '),id+' '+await text('developer-frame'))
      await click('primary')
      await click('leave')
      await click('open-theory-exam')
      await by('te-review').waitFor()
      assert.equal(await text('te-title'),prompt)
      await click('te-review-back')
    }
    return {pictures:cards.length,restoredTraffic:true,returnedToReview:true}
  } finally { await context.close() }
}
