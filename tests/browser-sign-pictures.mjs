import assert from 'node:assert/strict'
import {accessibilityChecks,checkContrast} from './accessibility.mjs'
import {checkReadable} from './playback-visibility.mjs'

export default async function signPictures(root,base) {
  const ctx=await root.context().browser().newContext({hasTouch:true,serviceWorkers:'block'})
  try{
    const page=await ctx.newPage(),errors=[]
    page.setDefaultTimeout(7500)
    page.on('pageerror',error=>errors.push(error.message))
    await page.goto(base)
    const by=id=>page.locator('#'+id)
    const dialog=by('sign-library'),answers=by('sign-answers'),query=by('sign-query')
    const key=name=>page.keyboard.press(name)
    const radio=id=>answers.locator('input[value="'+id+'"]')
    const audit=await accessibilityChecks(page),review=new Set()
    async function check(name){
      assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Overflow '+name)
      for(const rule of await audit(name,{recheckContrast:true,measureText:el=>checkContrast(el,true)}))review.add(rule)
    }
    await by('startup').waitFor({state:'hidden'})
    const cases=[
      ['fi',320,480,'C32 30','C32_3','Nopeusrajoitus 30 km/h','Valitsit'],
      ['sv',640,320,'F3','F3','Körfältsspecifik orienteringstavla','Du valde'],
      ['en',390,600,'H12.14','H12.14','Vehicle category, light electric vehicle','You chose'],
    ]
    for(const [lang,width,height,search,id,name,chosen] of cases){
      await page.setViewportSize({width,height})
      await by('open-settings').click()
      await by('settings-language').selectOption(lang)
      await key('Escape')
      await by('open-signs').press('Enter')
      await query.fill('zzzz')
      assert.ok(await by('sign-find').isDisabled())
      await query.fill(search)
      await by('sign-mastery').filter({hasText:'0/1'}).waitFor()
      await by('sign-find').press('Enter')
      assert.equal(await by('sign-question').textContent(),name)
      assert.ok(await by('sign-question').evaluate(el=>document.activeElement===el))
      assert.equal(await answers.getAttribute('aria-describedby'),'sign-question')
      assert.equal(await answers.getByRole('radio').count(),4)
      assert.ok(await by('sign-picture').isHidden())
      assert.ok(await by('sign-submit').isDisabled())
      const pictures=answers.locator('img')
      await pictures.evaluateAll(images=>Promise.all(images.map(image=>image.decode())))
      assert.equal(await pictures.count(),4)
      const descriptions=await pictures.evaluateAll(images=>images.map(img=>img.alt))
      assert.equal(new Set(descriptions).size,4)
      for(const description of descriptions)assert.equal(await answers.getByRole('radio',{name:description,exact:true}).count(),1)
      await check(lang+' picture choices')
      const choices=await answers.locator('input').evaluateAll(nodes=>nodes.map(node=>node.value))
      const wrong=choices.find(value=>value!==id)
      await key('Tab')
      for(let i=0;i<4;i++){
        const label=answers.locator('label').nth(i)
        assert.ok(await label.evaluate(el=>el.contains(document.activeElement)))
        await checkReadable(label)
        if(i!==3)await key('ArrowDown')
      }
      const wrongImage=radio(wrong).locator('..').locator('img')
      await wrongImage.tap()
      assert.ok(await radio(wrong).isChecked())
      await by('sign-submit').tap()
      assert.ok(await by('sign-verdict').evaluate(el=>el===document.activeElement))
      assert.ok((await by('sign-verdict').textContent()).includes(name))
      assert.ok((await by('sign-choice-title').textContent()).startsWith(chosen))
      assert.equal(await by('sign-choice-picture').locator('img').getAttribute('src'),await wrongImage.getAttribute('src'))
      assert.equal(await by('sign-correct-picture').locator('img').getAttribute('alt'),descriptions[choices.indexOf(id)])
      assert.ok((await by('sign-choice-source').textContent()).includes(', '+wrong.split('_')[0]))
      assert.ok((await by('sign-choice-explanation').textContent()).length>15)
      assert.equal(await by('sign-choice-source').getAttribute('hreflang'),lang==='sv'?'sv':'fi')
      await check(lang+' answer comparison')
      await by('sign-next').tap()
      await by('sign-repeat').press('Enter')
      assert.equal(await by('sign-question').textContent(),name)
      assert.equal(await pictures.count(),4)
      assert.ok(await radio(wrong).isVisible())
      assert.equal(await answers.locator('input:checked').count(),0)
      await radio(id).check()
      await by('sign-submit').press('Enter')
      assert.ok(await by('sign-chosen').isHidden())
      await by('sign-next').press('Enter')
      assert.ok(await by('sign-repeat').isHidden())
      await by('sign-new').press('Enter')
      assert.equal(await pictures.count(),4)
      await by('sign-back').press('Enter')
      assert.ok(await by('sign-find').evaluate(el=>el===document.activeElement))
      assert.equal(await query.inputValue(),search)
      await by('sign-mastery').filter({hasText:'1/1'}).waitFor()
      await by('sign-start').press('Enter')
      assert.equal(await pictures.count(),0)
      assert.ok(await by('sign-picture').isVisible())
      await key('Escape')
    }
    await page.route(/\/F1\.1-.*\.webp$/,route=>route.fulfill({contentType:'image/webp',body:'invalid'}))
    await page.reload()
    await by('startup').waitFor({state:'hidden'})
    await by('open-signs').press('Enter')
    await dialog.waitFor()
    await query.fill('F1.1')
    const card=dialog.locator('li details')
    await card.locator('summary').press('Enter')
    const description=await card.locator('.sign-description').innerText()
    await card.locator('img').waitFor({state:'hidden'})
    await by('sign-find').press('Enter')
    await radio('F1.1').locator('..').filter({hasText:description}).waitFor()
    await answers.getByRole('radio',{name:description,exact:true}).check()
    await by('sign-submit').click()
    assert.ok(await by('sign-chosen').isHidden())
    await key('Escape')
    // The answer is saved in the background; reload only once IndexedDB holds it.
    await page.waitForFunction(()=>new Promise(resolve=>{
      const open=indexedDB.open('ajovuoro')
      open.onerror=()=>resolve(false)
      open.onsuccess=()=>{
        const read=open.result.transaction('passed-tasks').objectStore('passed-tasks').getKey('liikennemerkki/F1.1')
        read.onsuccess=()=>{open.result.close();resolve(read.result!==undefined)}
        read.onerror=()=>{open.result.close();resolve(false)}
      }
    }),null,{polling:100})
    await page.reload()
    await by('startup').waitFor({state:'hidden'})
    await by('open-signs').click()
    await query.fill('F1.1')
    await by('sign-mastery').filter({hasText:'1/1'}).waitFor()
    assert.deepEqual(errors,[])
    return {languages:3,keyboard:true,touch:true,comparison:true,missingImage:true,manualReview:[...review]}
  }finally{await ctx.close()}
}
