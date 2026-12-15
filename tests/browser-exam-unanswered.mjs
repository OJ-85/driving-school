import assert from 'node:assert/strict'
import {accessibilityChecks} from './accessibility.mjs'

const locales = [
  ['fi','Vastaamatta','Avaa kysymys','Seuraava avoin kysymys'],
  ['sv','Obesvarade','Öppna fråga','Nästa obesvarade fråga'],
  ['en','Unanswered','Open question','Next unanswered question'],
]

export default async function unanswered(root,base) {
  for (const [language,remaining,open,next] of locales) {
    const context=await root.context().browser().newContext({
      viewport:{width:language==='fi'?1024:320,height:740},hasTouch:true,serviceWorkers:'block',
    })
    try {
      const page=await context.newPage()
      page.setDefaultTimeout(15000)
      const errors=[]
      page.on('pageerror',error=>errors.push(error.message))
      const field=id=>page.locator('#'+id)
      const click=id=>field(id).click()
      const key='ajovuoro.theory-exam.v1'
      const saved=()=>page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),key)
      await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'))
      await page.goto(base)
      await field('startup').waitFor({state:'hidden'})
      await click('open-settings')
      await field('settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').click()
      await click('open-theory-exam')
      await click('te-start')
      await field('te-questions').waitFor()
      assert.ok(await field('te-next-open').isHidden())
      // Resume near the end with gaps in each section and answers whose value is zero.
      await page.evaluate(k=>{
        const exam=JSON.parse(sessionStorage.getItem(k))
        exam.index=60
        exam.items.forEach((item,i)=>{ if (![0,3,15,69].includes(i)) item.answer=0 })
        sessionStorage.setItem(k,JSON.stringify(exam))
      },key)
      const before=await saved()
      await page.reload()
      await click('open-theory-exam')
      await click('te-finish')
      const rows=field('te-sections').locator('li')
      const links=field('te-sections').locator('button')
      assert.match(await field('te-count').innerText(),/4\/70/)
      assert.deepEqual(await links.allTextContents(),[1,16,70].map(n=>open+' '+n))
      for(const [i,count] of ['2/15','1/50','1/5'].entries()){
        assert.ok((await rows.nth(i).innerText()).includes(remaining+' '+count))
      }
      assert.ok(await field('te-result').isHidden())
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert.deepEqual(await saved(),before)
      const audit=await accessibilityChecks(page)
      await audit(language+' unanswered questions')
      if (language==='fi') await page.screenshot({path:'output/exam-unanswered.png'})
      await click('te-back')
      assert.equal(await field('te-jump').inputValue(),'60')
      await click('te-finish')
      await links.nth(1).focus()
      await page.keyboard.press('Enter')
      assert.equal(await page.evaluate(()=>document.activeElement.id),'te-title')
      assert.equal(await field('te-jump').inputValue(),'15')
      assert.deepEqual(await saved(),{...before,index:15})
      const answer=()=>field('te-answers').locator('input[value="0"]').check()
      await answer()
      await click('te-finish')
      assert.deepEqual(await links.allTextContents(),[open+' 1',open+' 70'])
      assert.ok((await rows.nth(1).innerText()).includes(remaining+' 0/50'))
      await links.last().tap()
      assert.equal(await field('te-jump').inputValue(),'69')
      assert.ok(await field('te-next').isHidden())
      assert.equal(await field('te-next-open').innerText(),next)
      await answer()
      await field('te-next-open').tap()
      assert.equal(await field('te-jump').inputValue(),'0')
      await answer()
      await click('te-next-open')
      assert.equal(await field('te-jump').inputValue(),'3')
      assert.ok(await field('te-next-open').isHidden())
      if (language!=='sv') await answer()
      await click('te-finish')
      const attempt=await saved()
      assert.equal(attempt.deadline,before.deadline)
      assert.equal(attempt.ended,undefined)
      if (language==='sv') {
        assert.equal(await links.innerText(),open+' 4')
        await page.clock.setFixedTime(new Date(attempt.deadline+1))
        await field('te-result').waitFor()
        assert.deepEqual(await saved(),{...attempt,ended:'expired'})
        assert.match(await field('te-end-reason').innerText(),/1\/70/)
      } else {
        assert.equal(await links.count(),0)
        assert.match(await field('te-count').innerText(),/0\/70/)
        assert.ok(attempt.items.every(item=>item.answer===0))
        await click('te-submit')
        assert.deepEqual(await saved(),{...attempt,ended:'submitted'})
      }
      assert.ok(await field('te-confirm').isHidden())
      assert.deepEqual(errors,[])
    } finally { await context.close() }
  }
  return {languages:locales.length,wrap:true,expired:true,submitted:true}
}
