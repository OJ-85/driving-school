import assert from 'node:assert/strict'
import {accessibilityChecks,checkContrast} from './accessibility.mjs'
import {checkReadable} from './playback-visibility.mjs'

export default async function signFocus(root,base) {
  const context=await root.context().browser().newContext({serviceWorkers:'block'})
  try{
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    const results=await practise(page,base)
    assert.deepEqual(errors,[])
    return results
  }finally{await context.close()}
}

async function practise(page,base) {
  const by=id=>page.locator('#'+id)
  const key=name=>page.keyboard.press(name)
  const dialog=by('sign-library')
  const labels=by('sign-answers').locator('label')
  const picture=by('sign-picture').locator('img')
  const query=by('sign-query')
  async function focused(node) {
    await checkReadable(node)
    assert.ok(await node.evaluate(el=>el.contains(document.activeElement)),'Lost keyboard focus on '+node)
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Sign library scrolls sideways')
  }
  async function start(code) {
    await query.fill(code)
    assert.equal(await dialog.locator('li').count(),1)
    await page.waitForFunction(()=>!document.getElementById('sign-start').disabled)
    await key('Tab')
    await focused(by('sign-start'))
    await key('Enter')
    await focused(by('sign-question'))
    assert.equal(await labels.count(),4)
  }
  await page.route(/\/F1\.1-.*\.webp$/,route=>route.fulfill({contentType:'image/webp',body:'invalid'}))
  await page.goto(base)
  await by('startup').waitFor({state:'hidden'})
  await page.evaluate(()=>{Math.random=()=>.41})
  const audit=await accessibilityChecks(page)
  const review=new Set()
  async function check(name){
    for(const rule of await audit(name,{recheckContrast:true,measureText:el=>checkContrast(el,true)}))review.add(rule)
  }
  const results=[]
  for(const [language,width,height] of [['fi',320,480],['sv',640,320],['en',390,600]]){
    await page.setViewportSize({width,height})
    await by('open-settings').click()
    await by('settings-language').selectOption(language)
    await key('Escape')
    await by('open-signs').press('Enter')
    await dialog.waitFor()
    for(const code of ['F3','H12.14']){
      await start(code)
      await picture.evaluate(img=>img.decode())
      assert.equal(await by('sign-question').getAttribute('aria-describedby'),'sign-picture')
      assert.equal(await picture.getAttribute('lang'),language)
      if(code==='F3'){
        await check(language+' direction sign')
        await checkContrast(labels.first())
      }
      for(const [step,index] of [0,1,2,3,2,1,0].entries()){
        await key(step===0?'Tab':step<=3?'ArrowDown':'ArrowUp')
        const choice=labels.nth(index)
        await focused(choice)
        await checkReadable(picture)
        assert.ok(await choice.locator('input').evaluate(input=>{
          const style=getComputedStyle(input)
          return style.outlineStyle==='solid' && parseFloat(style.outlineWidth)>=2
        }))
      }
      await key('Tab')
      await focused(by('sign-submit'))
      await key('Enter')
      await focused(by('sign-verdict'))
      await key('Tab')
      await focused(by('sign-source'))
      await key('Tab')
      if(await by('sign-chosen').isVisible()){
        await focused(by('sign-choice-source'))
        await key('Tab')
      }
      await focused(by('sign-next'))
      await key('Enter')
      await focused(by('sign-question'))
      assert.equal(await by('sign-question').getAttribute('aria-describedby'),null)
      await by('sign-back').press('Enter')
      await focused(by('sign-start'))
      assert.equal(await query.inputValue(),code)
      results.push({language,width,height,code})
    }
    // A damaged download should leave the same description in the list and the question.
    await query.fill('F1.1')
    const card=dialog.locator('li details')
    await card.locator('summary').press('Enter')
    const description=await card.locator('.sign-description').innerText()
    assert.ok(description.length>20)
    await card.locator('img').waitFor({state:'hidden',timeout:3000})
    await check(language+' sign description')
    await start('F1.1')
    await picture.waitFor({state:'detached',timeout:3000})
    assert.equal(await by('sign-picture').textContent(),description)
    await key('Tab')
    await focused(labels.first())
    await key('Space')
    await key('Tab')
    await focused(by('sign-submit'))
    await key('Enter')
    await focused(by('sign-verdict'))
    await key('Escape')
    await dialog.waitFor({state:'hidden'})
  }
  return {results,manualReview:[...review]}
}
