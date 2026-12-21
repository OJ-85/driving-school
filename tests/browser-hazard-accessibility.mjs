import assert from 'node:assert/strict'
import {accessibilityChecks,checkContrast} from './accessibility.mjs'
import {checkReadable} from './playback-visibility.mjs'

export default async function hazardAccessibility(page,base) {
  const by=id=>page.locator('#'+id)
  const key=name=>page.keyboard.press(name)
  await page.goto(base)
  await by('startup').waitFor({state:'hidden'})
  const audit=await accessibilityChecks(page)
  const review=new Set(),results=[]
  const caps=by('clip-keys').locator('kbd:visible')
  const start=by('clip-start')
  for(const [language,width,height,zoom,keys] of [
    ['fi',320,640,100,['F','Esc']],
    ['sv',320,568,130,['Mellanslag','O','Höger Shift','P']],
    ['en',390,844,100,['Space','O','Right Shift','P']],
    ['fi',1024,600,100,['Välilyönti','O','Oikea Shift','P']],
  ]){
    await page.setViewportSize({width,height})
    await page.evaluate(percent=>{document.documentElement.style.fontSize=percent+'%'},zoom)
    await by('open-settings').click()
    await by('settings-language').selectOption(language)
    if(language==='sv'){
      await by('keyboard-panel summary').click()
      await by('binding-spotHazard').selectOption('Space')
      await by('binding-spotHazard-2').selectOption('KeyO')
      await by('binding-pause').selectOption('ShiftRight')
      await by('binding-pause-2').selectOption('KeyP')
    }
    await key('Escape')
    if(!await by('tools-menu').evaluate(menu=>menu.open)) await by('tools-summary').click()
    await by('open-clips').focus()
    await key('Enter')
    await by('clip-start:enabled').waitFor()
    await key('Tab')
    assert.ok(await start.evaluate(el=>el.matches(':focus-visible')))
    assert.deepEqual(await caps.allTextContents(),keys)
    const description=await start.getAttribute('aria-describedby')
    assert.equal(description,'clip-instructions clip-keys')
    await page.waitForFunction(()=>{
      const keys=document.getElementById('clip-keys').getBoundingClientRect()
      const start=document.getElementById('clip-start').getBoundingClientRect()
      const video=document.getElementById('viewport').getBoundingClientRect()
      return keys.top>=(video.right<=keys.left ? 0 : video.bottom) && start.bottom<=innerHeight
    },null,{timeout:3000})
    for(const cap of await caps.all()) {
      await checkReadable(cap)
      await checkContrast(cap,true)
    }
    await checkReadable(start)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    for(const rule of await audit(language,{recheckContrast:true,measureText:el=>checkContrast(el,true)})) review.add(rule)
    await key('Enter')
    await checkReadable(by('clip-react'))
    await key('Escape')
    await by('clip-react:disabled').waitFor()
    await checkReadable(by('clip-react'))
    await checkReadable(by('clip-pause'))
    await by('clip-leave').click()
    results.push({language,width,zoom})
  }
  assert.ok(!review.has('color-contrast'),'Unresolved hazard player contrast')
  return {results,manualReview:[...review]}
}
