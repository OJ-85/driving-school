import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'

export default async function lessonRepeat(page,base) {
  const {by,text,click,ready,reload} = await replayBrowser(page)
  const loaded = () => page.waitForFunction(()=>!document.getElementById('guided-mode').hasAttribute('aria-busy'),null,{polling:25})
  await page.goto(base)
  await ready()
  await loaded()
  await page.evaluate(async()=>{
    const db = await new Promise((resolve,reject)=>{
      const req = indexedDB.open('ajovuoro')
      req.onsuccess = ()=>resolve(req.result)
      req.onerror = ()=>reject(req.error)
    })
    const tx = db.transaction('passed-tasks','readwrite')
    for (const id of ['6/koivula-pedestrian','6/koivula-cycle-turn','ohitettu/17','ohitettu/18','ohitettu/19',
      '20/course-braking-dry/20','20/course-braking-dry/50']) tx.objectStore('passed-tasks').put(true,id)
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)})
    db.close()
  })
  await reload()
  await loaded()
  await click('guided-mode')
  const rows = by('lesson-tasks').locator('li')
  const choice = n=>rows.nth(n-1).locator('button')
  const select = async n=>{
    await choice(n).focus()
    await page.keyboard.press('Enter')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'title')
    assert.equal(await rows.nth(n-1).getAttribute('aria-current'),'step')
  }
  await by('lesson').selectOption('6')
  assert.equal(await rows.nth(1).getAttribute('aria-current'),'step')
  await select(3)
  assert.equal(await text('primary'),'Kertaa tehtävä')
  assert.ok(await by('lesson').locator('option[value="7"]').isDisabled())
  await select(2)
  assert.equal(await text('primary'),'Aloita tehtävä')
  await by('lesson-series').selectOption('risk')
  assert.equal(await by('lesson').inputValue(),'20')
  await page.setViewportSize({width:360,height:800})
  for (const [locale,repeat,resume] of [
    ['fi','Kertaa tehtävä','Jatka tehtävään 3'],
    ['sv','Repetera uppgiften','Fortsätt till uppgift 3'],
    ['en','Practise task again','Continue to task 3'],
  ]) {
    await by('lesson-language').selectOption(locale)
    assert.equal(await choice(4).count(),0)
    assert.ok((await choice(2).innerText()).includes('50 km/h · '+repeat))
    assert.ok(await choice(2).evaluate(node=>node.scrollWidth<=node.clientWidth))
    await select(2)
    assert.equal(await text('primary'),repeat)
    assert.ok((await text('description')).includes('50 km/h'))
    assert.ok((await choice(3).innerText()).endsWith(resume))
    await select(3)
    assert.ok((await text('description')).includes('20 km/h'))
    assert.match(await text('lesson-progress'),/2\/4/)
  }
  await page.setViewportSize({width:900,height:700})
  await select(1)
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await page.evaluate(()=>{
    window.advance()
    for (let i=0;i<18;i++) window.advance()
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown',bubbles:true}))
    for (let i=0;i<700 && document.getElementById('review').hidden;i+=5) window.advance(5)
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown',bubbles:true}))
  })
  assert.ok(await by('continue-lesson').isVisible(),await text('title'))
  assert.equal(await text('continue-lesson'),'Continue to task 3')
  assert.match(await text('lesson-progress'),/2\/4/)
  await click('continue-lesson')
  assert.match(await text('stage'),/Task 3\/4/)
  await select(1)
  await reload()
  await loaded()
  assert.match(await text('stage'),/Task 3\/4/)
  assert.match(await text('lesson-progress'),/2\/4/)
  assert.equal(await choice(4).count(),0)
  return {languages:3,keyboard:true,partialLesson:true,speedVariants:true,resumed:3}
}
