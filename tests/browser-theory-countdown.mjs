import assert from 'node:assert/strict'
import {checkReadable} from './playback-visibility.mjs'

// Do not focus the extension or scroll to the alert before checking it.
// Both can pass even when the learner never saw the time warning.
export default async function theoryCountdown(page,base) {
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).click()
  const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('ajovuoro.theory-exam.v1')))
  const time=async seconds=>{
    await page.clock.setFixedTime(new Date((await saved()).deadline-seconds*1000))
    const value=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
    await page.waitForFunction(value=>document.getElementById('te-clock').textContent.endsWith(value),value)
  }
  const visible=async target=>{
    await checkReadable(by('te-extend'))
    await checkReadable(by('te-clock'))
    await checkReadable(target)
    assert.ok(await target.evaluate(el=>el.contains(document.activeElement)),'Lost focus on '+target)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow')
  }
  const resizeVideo=async (width,height)=>{
    await page.setViewportSize({width,height})
    // The resized video can be painted one frame before the observer moves
    // the pinned timer. Require both to be in place before hit-testing the answer.
    await page.waitForFunction(({width,height})=>{
      const video=document.getElementById('viewport').getBoundingClientRect()
      const timer=document.getElementById('te-countdown').getBoundingClientRect()
      return innerWidth===width && innerHeight===height && video.width<=width &&
        Math.abs(timer.top-video.bottom)<1
    },{width,height},{timeout:2000})
  }
  await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'))
  await page.setViewportSize({width:320,height:568})
  await page.goto(base)
  await page.evaluate(()=>{Math.random=()=>.41})
  await click('open-theory-exam')
  await click('te-start')
  const labels=by('te-answers').locator('label')
  const results=[]
  for(const [language,index,width,height] of [['fi',15,320,568],['sv',65,390,680],['en',0,640,320]]) {
    if(language!=='fi'){
      await click('te-leave')
      await page.setViewportSize({width,height})
      await click('open-settings')
      await by('settings-language').selectOption(language)
      await page.keyboard.press('Escape')
      await click('open-theory-exam')
    }
    await by('te-jump').selectOption(String(index))
    await click('te-go')
    if(index===15)await by('theory-picture').locator('img').first().waitFor()
    if(index===65)await by('theory-play').waitFor()
    await labels.first().locator('input').check()
    await labels.first().evaluate((el,block)=>el.scrollIntoView({block}),index===0 ? 'end' : 'start')
    await checkReadable(labels.first())
    const before=await saved()
    await time(301)
    assert.ok(await by('te-extend').isHidden())
    await time(300)
    await visible(labels.first())
    assert.ok((await by('te-time-warning').textContent()).includes('5 min'))
    await page.keyboard.press('ArrowDown')
    await visible(labels.nth(1))
    if(index===65){
      // Height-only changes leave the countdown bar the same size.
      await labels.nth(1).evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}))
      await visible(labels.nth(1))
      await resizeVideo(390,480)
      await visible(labels.nth(1))
      await resizeVideo(320,480)
      await visible(labels.nth(1))
    }
    await time(60)
    await visible(labels.nth(1))
    assert.equal(await by('theory-exam-panel').getAttribute('lang'),language)
    assert.ok((await by('te-time-warning').textContent()).includes('1 min'))
    await page.keyboard.press('Tab')
    await visible(index===0 ? by('te-next') : by('te-prev'))
    if(index===65){
      await click('te-next')
      await by('theory-play').waitFor()
      await visible(by('te-title'))
      await click('te-prev')
      await by('theory-play').waitFor()
      await visible(by('te-title'))
      await page.keyboard.press('Shift+Tab')
      await visible(by('te-extend'))
    }
    await click('te-finish')
    await visible(by('te-title'))
    await by('te-submit').focus()
    await visible(by('te-submit'))
    await page.keyboard.press('Shift+Tab')
    await visible(by('te-back'))
    const confirmed=await saved()
    if(index===0){
      for(let n=0;n<6 && !await by('te-extend').evaluate(el=>el===document.activeElement);n++)
        await page.keyboard.press('Shift+Tab')
      await visible(by('te-extend'))
      await page.keyboard.press('Enter')
    }else await click('te-extend')
    const after=await saved()
    assert.equal(after.deadline,before.deadline+300000)
    assert.deepEqual(after.items,confirmed.items)
    assert.equal(after.index,index)
    assert.ok(await by('te-extend').isHidden())
    await checkReadable(by('te-title'))
    await click('te-back')
    assert.ok(await labels.nth(1).locator('input').isChecked())
    results.push({language,index,width,height})
  }
  await time(30)
  await click('te-finish')
  await click('te-submit')
  await by('te-result').waitFor()
  assert.ok(await by('te-clock').isHidden() && await by('te-extend').isHidden())
  return results
}
