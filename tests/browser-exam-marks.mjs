import assert from 'node:assert/strict'
import {accessibilityChecks} from './accessibility.mjs'
import {checkReadable} from './playback-visibility.mjs'

const locales=[
  ['fi','Merkitse tarkistettavaksi','Seuraava merkitty kysymys','Tarkistettavaksi merkityt kysymykset','merkitty','vastattu','avoin'],
  ['sv','Markera för granskning','Nästa markerade fråga','Frågor markerade för granskning','markerad','besvarad','obesvarad'],
  ['en','Mark for review','Next marked question','Questions marked for review','marked','answered','unanswered'],
]

export default async function examMarks(root,base) {
  for(const [lang,mark,next,list,marked,answered,open] of locales) {
    const context=await root.context().browser().newContext({viewport:{width:320,height:680},hasTouch:true,serviceWorkers:'block'})
    try {
      const page=await context.newPage()
      page.setDefaultTimeout(12000)
      const by=id=>page.locator('#'+id)
      const click=id=>by(id).click()
      const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('ajovuoro.theory-exam.v1')))
      const checkPosition=async index=>{
        assert.equal(await by('te-jump').inputValue(),String(index))
        assert.ok(await by('te-title').evaluate(el=>el===document.activeElement))
        await checkReadable(by('te-title'))
      }
      const jump=async index=>{
        await by('te-jump').selectOption(String(index))
        await click('te-go')
        await checkPosition(index)
      }
      await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'))
      await page.goto(base)
      await by('startup').waitFor({state:'hidden'})
      await click('open-settings')
      await by('settings-language').selectOption(lang)
      await page.keyboard.press('Escape')
      await click('open-theory-exam')
      await click('te-start')
      await by('te-questions').waitFor()
      const original=await saved()
      const box=page.getByRole('checkbox',{name:mark,exact:true})
      await box.focus()
      await page.keyboard.press('Space')
      assert.ok(await box.isChecked())
      assert.equal(await by('te-title').getAttribute('aria-describedby'),'te-counter')
      assert.ok((await by('te-counter').innerText()).endsWith('1/70 · '+marked))
      assert.ok(await by('te-next-marked').isHidden())
      assert.deepEqual(await saved(),{...original,marked:[0]})
      await by('te-answers').locator('input[value="0"]').check()
      assert.ok((await by('te-jump').locator('option:checked').innerText()).startsWith('1. '+marked+' · '+answered))
      await jump(69)
      assert.ok(!await box.isChecked())
      await box.tap()
      await jump(15)
      await box.tap()
      const before=await saved()
      assert.deepEqual(before.marked,[0,15,69])
      assert.equal(before.deadline,original.deadline)
      assert.equal(before.items[0].answer,0)
      assert.ok((await by('te-jump').locator('option:checked').innerText()).startsWith('16. '+marked+' · '+open))
      await page.reload()
      await click('open-theory-exam')
      await by('te-questions').waitFor()
      assert.ok(await box.isChecked())
      assert.deepEqual(await saved(),before)
      const shortcut=page.getByRole('button',{name:next,exact:true})
      await shortcut.tap()
      await checkPosition(69)
      await shortcut.tap()
      await checkPosition(0)
      assert.ok(await by('te-answers').locator('input[value="0"]').isChecked())
      const audit=await accessibilityChecks(page)
      await audit(lang+' marked question')
      if(lang==='en') await page.screenshot({path:'output/exam-mark-question.png',fullPage:true})
      await click('te-finish')
      const details=by('te-marked'),links=details.locator('button')
      assert.equal(await details.locator('summary').innerText(),list+' (3)')
      assert.equal(await by('te-title').getAttribute('aria-describedby'),null)
      assert.match(await by('te-count').innerText(),/69\/70/)
      assert.ok(await by('te-result').isHidden())
      assert.deepEqual((await links.allTextContents()).map(s=>s.split('.')[0]),['1','16','70'])
      assert.ok((await links.first().innerText()).endsWith(' · '+answered))
      assert.ok((await links.last().innerText()).endsWith(' · '+open))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await audit(lang+' before submission')
      if(lang==='en') await page.screenshot({path:'output/exam-mark-list.png',fullPage:true})
      await links.nth(1).focus()
      await page.keyboard.press('Enter')
      await checkPosition(15)
      await box.uncheck()
      assert.ok((await by('te-counter').innerText()).endsWith('16/70'))
      await click('te-next-marked')
      await checkPosition(69)
      assert.deepEqual(await saved(),{...before,index:69,marked:[0,69]})
      await click('te-finish')
      assert.equal(await links.count(),2)
      if(lang==='sv') await page.clock.setFixedTime(new Date(original.deadline+1))
      else await click('te-submit')
      await by('te-result').waitFor()
      const {marked:removed,...rest}=before
      assert.deepEqual(await saved(),{...rest,index:69,ended:lang==='sv'?'expired':'submitted'})
      await click('te-again')
      assert.ok(!await box.isChecked())
      assert.ok(await by('te-next-marked').isHidden())
      await click('te-finish')
      assert.ok(await details.isHidden())
      if(lang==='en') {
        await click('te-back')
        await page.evaluate(()=>{
          const key='ajovuoro.theory-exam.v1'
          const exam=JSON.parse(sessionStorage.getItem(key))
          exam.marked=exam.items.map((_,i)=>i)
          sessionStorage.setItem(key,JSON.stringify(exam))
        })
        await page.reload()
        await click('open-theory-exam')
        await click('te-finish')
        assert.ok(!await details.evaluate(el=>el.open))
        assert.equal(await links.count(),70)
        await details.locator('summary').tap()
        await links.last().tap()
        await checkPosition(69)
        assert.ok(await box.isChecked())
        await shortcut.tap()
        await checkPosition(0)
      }
    } finally {await context.close()}
  }
  return {languages:locales.length,sections:3,reload:true,keyboard:true,touch:true,submitted:true,expired:true}
}
