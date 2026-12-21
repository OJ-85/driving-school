import assert from 'node:assert/strict'
import {accessibilityChecks} from './accessibility.mjs'
import {checkReadable} from './playback-visibility.mjs'

// A missed picture set must be reviewable on its own, in two rounds, across
// the Helsinki daylight saving boundary. Leave the other exam items unanswered.
const pictures=['kuva-harjuntie-vasemmalta','kuva-harjuntie-oma-kaista','kuva-harjuntie-ensimmainen',
  'kuva-inspection-tyres-fault','kuva-inspection-lights-sound','kuva-inspection-coolant-fault',
  'kuva-inspection-oil-sound','kuva-asemakatu-taaempi']

export default async function scheduledReview(root,base) {
  const ctx=await root.context().browser().newContext({timezoneId:'Europe/Helsinki',viewport:{width:320,height:680},hasTouch:true,serviceWorkers:'block'})
  try {
    const page=await ctx.newPage(),errors=[]
    page.setDefaultTimeout(15000)
    page.on('pageerror',error=>errors.push(error.message))
    const by=id=>page.locator('#'+id)
    const click=id=>by(id).click()
    const text=id=>by(id).innerText()
    const day=value=>page.clock.setFixedTime(new Date(value+'T10:00:00Z'))
    const language=async value=>{
      await click('open-settings')
      await by('settings-language').selectOption(value)
      await page.keyboard.press('Escape')
    }
    const question=by('theory-question'),open=by('open-theory-review')
    const leave=async()=>{
      await click('theory-leave')
      assert.ok(await open.evaluate(el=>el===document.activeElement),'Did not return focus to the review entry')
    }
    await day('2026-03-28')
    await page.goto(base)
    await by('startup').waitFor({state:'hidden'})
    assert.equal(await open.innerText(),'Teorian välikertaus')
    await open.focus()
    await page.keyboard.press('Enter')
    await by('theory-new').waitFor()
    assert.equal(await question.innerText(),'Ei kerrattavaa juuri nyt')
    assert.match(await text('theory-review-summary'),/seuraavana päivänä/)
    assert.ok(await by('theory-form').isHidden())
    await leave()

    await click('open-theory-exam')
    await click('te-start')
    await by('te-questions').waitFor()
    await page.evaluate(ids=>{
      const key='ajovuoro.theory-exam.v1'
      const exam=JSON.parse(sessionStorage.getItem(key))
      ids.forEach((id,i)=>{
        const previous=exam.items.findIndex(item=>item.id===id)
        if(previous>=0) exam.items[previous]=exam.items[15+i]
        exam.items[15+i]={id,order:[0,1],answer:0}
      })
      sessionStorage.setItem(key,JSON.stringify(exam))
    },pictures)
    await page.reload()
    await click('open-theory-exam')
    await click('te-finish')
    await click('te-submit')
    await by('te-result').waitFor()
    await click('te-leave')
    await click('open-theory-review')
    await by('theory-new').waitFor()
    assert.match(await text('theory-review-summary'),/29\.3\.2026/)
    assert.ok(await by('theory-due').isHidden())
    await leave()

    await day('2026-03-29')
    await page.reload()
    await language('en')
    assert.equal(await open.innerText(),'Scheduled theory review')
    await open.tap()
    const seen=new Set()
    const answer=async value=>{
      await by('theory-answers').locator('input[value="'+value+'"]').check()
      await click('theory-submit')
      await by('theory-verdict').waitFor()
    }
    const audit=await accessibilityChecks(page)
    for(const count of [6,2]) {
      for(let i=1;i<=count;i++) {
        await by('theory-picture').locator('img').first().waitFor()
        const prompt=await question.innerText()
        assert.ok(!seen.has(prompt),'Question repeated across rounds')
        seen.add(prompt)
        assert.equal(await text('theory-counter'),'Traffic situation picture · '+i+'/'+count+' · Spaced review')
        const missed=seen.size===1
        await answer(missed?0:1)
        if(missed) {
          const verdict=await text('theory-verdict')
          assert.match(verdict,/correct answer/i)
          await click('theory-drive')
          await by('primary').waitFor()
          assert.ok(await open.isHidden())
          await click('primary')
          await page.locator('#drive-panel[data-mode="drive"]').waitFor()
          await page.keyboard.press('Escape')
          await click('leave')
          await click('open-theory')
          await by('theory-feedback').waitFor()
          assert.equal(await question.innerText(),prompt)
          assert.equal(await text('theory-verdict'),verdict)
          assert.ok(await by('theory-answers').locator('input:checked').isDisabled())
        } else assert.match(await text('theory-verdict'),/^Correct/)
        await click('theory-next')
      }
      await by('theory-scores').waitFor()
      await checkReadable(question)
      if(count===6) {
        assert.match(await text('theory-review-summary'),/review: 2/)
        assert.equal(await text('theory-due'),'Review due questions')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await audit('scheduled theory summary')
        await by('theory-due').focus()
        await page.keyboard.press('Enter')
        await by('theory-form').waitFor()
        await checkReadable(question)
      }
    }
    assert.equal(seen.size,8)
    assert.ok(await by('theory-due').isHidden())
    assert.match(await text('theory-review-summary'),/30\/03\/2026/)
    await leave()
    await day('2026-03-30')
    await language('sv')
    assert.equal(await open.innerText(),'Repetera teorifrågor')
    await open.tap()
    await by('theory-form').waitFor()
    assert.equal(await text('theory-counter'),'Bildfråga · 1/1 · Repetition')
    await answer(1)
    await click('theory-next')
    await by('theory-scores').waitFor()
    assert.ok(await by('theory-due').isHidden())
    assert.match(await text('theory-review-summary'),/1\.4\.2026|2026-04-01/)
    assert.equal(await text('theory-new'),'Starta en vanlig teoriövning')
    await click('theory-new')
    await by('theory-form').waitFor()
    assert.match(await text('theory-counter'),/1\/6$/)
    await leave()
    assert.deepEqual(errors,[])
    return {languages:3,scheduled:seen.size,rounds:[6,2,1],resumed:true,mixed:true}
  } finally {await ctx.close()}
}
