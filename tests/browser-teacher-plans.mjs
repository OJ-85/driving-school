import assert from 'node:assert/strict'
import {accessibilityChecks} from './accessibility.mjs'
import {checkReadable} from './playback-visibility.mjs'

const encode=data=>Buffer.from(JSON.stringify(data)).toString('base64url')
const created=Date.UTC(2026,11,15,12)
const drive=(lesson,minutes)=>({ended:created-minutes*60000,title:'Harjoitus '+lesson,
  titles:{sv:'Övning '+lesson,en:'Exercise '+lesson},outcome:'finished',faults:2,lesson})
const report={version:1,created,drives:5,grades:[[4,5,4,3,3],[3,3],[5],[]],observations:[]}

export default async function teacherPlans(page,base) {
  page.setDefaultTimeout(10000)
  const by=id=>page.locator('#report-'+id)
  const key=name=>page.keyboard.press(name)
  const focused=async target=>assert.ok(await target.evaluate(node=>node===document.activeElement),'Expected focus on '+target)
  const language=by('language'),plans=by('plan'),back=by('back'),buttons=by('recent').getByRole('button')
  const url=base+'opettaja.html'
  const review=new Set()
  await page.setViewportSize({width:320,height:640})
  await page.goto(url)
  await by('help').waitFor()
  assert.equal(await plans.locator('option').count(),20)
  assert.ok(await back.isHidden())
  const audit=await accessibilityChecks(page)
  for(const first of [1,6,11,16]) {
    const recent=Array.from({length:5},(_,i)=>drive(first+i,i+1))
    const fragment=encode({...report,recent})
    await page.goto(url+'#'+fragment)
    await buttons.first().filter({hasText:String(first)}).waitFor()
    for(const [locale,action] of [['fi','Tunnin'],['sv','Plan för lektion'],['en','Lesson']]) {
      await language.selectOption(locale)
      await page.evaluate(locale=>{document.documentElement.style.fontSize=locale==='sv'?'130%':'100%'},locale)
      assert.equal(await page.getByRole('table').count(),2)
      assert.equal(await page.getByRole('columnheader').count(),6)
      assert.equal(await page.getByRole('rowheader').count(),9)
      await language.focus()
      for(let i=0;i<5;i++){
        const button=buttons.nth(i),number=first+i
        await key('Tab')
        await focused(button)
        assert.ok((await button.innerText()).includes(action+' '+number))
        const full=await plans.locator('option[value="'+number+'"]').textContent()
        await key('Enter')
        await focused(plans)
        assert.equal(await plans.inputValue(),String(number))
        assert.equal(await by('plan-title').textContent(),full)
        for(const part of ['goal','prepare','observe','debrief']) assert.ok((await by('plan-'+part).textContent()).length>10)
        await checkReadable(plans)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow at lesson '+number+' '+locale)
        await key('Tab')
        await focused(back)
        await key('Space')
        await focused(button)
        await checkReadable(button)
        assert.equal(new URL(page.url()).hash,'#'+fragment)
      }
      if(first===1) for(const rule of await audit(locale,{recheckContrast:true}))review.add(rule)
    }
  }
  const practice=by('practice-plan')
  const recommendation={area:1,title:'Harjoitus',lesson:20}
  await page.goto(url+'#'+encode({...report,recent:[drive(3,1)],recommendation}))
  await practice.waitFor()
  await language.selectOption('en')
  assert.equal(await by('practice').locator('span').getAttribute('lang'),'fi')
  await language.focus()
  await key('Tab')
  await focused(practice)
  await key('Space')
  await focused(plans)
  assert.equal(await plans.inputValue(),'20')
  assert.equal(await back.textContent(),'Back to suggested exercise')
  await back.press('Enter')
  await focused(practice)
  await key('Tab')
  await focused(buttons.first())
  await key('Enter')
  assert.equal(await plans.inputValue(),'3')
  assert.equal(await back.textContent(),'Back to latest drives')
  await back.press('Enter')
  await focused(buttons.first())
  // The new report URL changed the language query and loaded a new document.
  const practiceAudit=await accessibilityChecks(page)
  for(const rule of await practiceAudit('en',{recheckContrast:true}))review.add(rule)
  assert.ok(!review.has('color-contrast'))
  for(const lesson of [undefined,99]){
    await page.goto(url+'#'+encode({...report,recommendation:{...recommendation,lesson}}))
    await by('practice').filter({hasText:lesson?'tunti 99':'Harjoitus'}).waitFor()
    assert.ok(await practice.isHidden())
  }
  await page.goto(url+'#'+encode({...report,recent:[drive(undefined,1),drive(99,2),drive(12,3)]}))
  await by('recent').getByText('tunti 99',{exact:false}).waitFor()
  assert.equal(await buttons.count(),1)
  await buttons.first().click()
  await language.selectOption('sv')
  assert.equal(await plans.inputValue(),'12')
  await back.click()
  await focused(buttons.first())

  // Never send a real learner link. Drive the same visibility refresh as
  // a teacher returning to the tab, with updated lists and revoked access.
  const endpoint='**/api/lesson-sync/instructor-report'
  const original=drive(5,2),older=drive(5,3),latest=drive(5,1)
  let rows=[original,older],revoked=false
  await page.route(endpoint,route=>route.fulfill(revoked ? {status:404} : {json:{snapshot:encode({...report,recent:rows})}}))
  const refresh=page.locator('#refresh-report')
  await page.goto(url+'?lang=en#live=view_'+'a'.repeat(43))
  await buttons.nth(1).waitFor()
  async function update(manual=false) {
    await Promise.all([page.waitForResponse(endpoint),manual ? key('Enter') :
      page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))])
    await page.locator('#refresh-report[aria-disabled=false]').waitFor()
  }
  await refresh.focus()
  await update(true)
  await focused(refresh)
  await key('Tab')
  await focused(buttons.first())
  rows=[latest,original,older]
  await update()
  await focused(buttons.nth(1))
  await key('Enter')
  await focused(plans)
  rows=[original,older]
  await update()
  await focused(plans)
  await back.click()
  await focused(buttons.first())
  await key('Enter')
  rows=[older]
  await update()
  await back.click()
  await focused(by('recent-title'))
  await key('Tab')
  await focused(buttons.first())
  // The shared data has no IDs. Ambiguity on either side of an update
  // should take us to the heading rather than the wrong drive.
  rows=[older,{...older}]
  await update()
  await focused(by('recent-title'))
  await key('Tab')
  await key('Enter')
  rows=[older]
  await update()
  await back.click()
  await focused(by('recent-title'))
  await key('Tab')
  await focused(buttons.first())
  revoked=true
  await update()
  await focused(by('status'))
  assert.ok(await page.locator('#report').isHidden())
  assert.equal(await buttons.count(),0)
  assert.ok(await back.isHidden())
  assert.equal(await plans.inputValue(),'5')
  return {plans:20,languages:3,liveReturn:true,revoked:true,manualReview:[...review]}
}
