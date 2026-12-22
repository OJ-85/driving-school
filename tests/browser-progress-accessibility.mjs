import assert from 'node:assert/strict'
import {accessibilityChecks,checkContrast} from './accessibility.mjs'

// A drive can contribute to several assessment rows. Check the real Tab
// order and what a learner sees when moving between them with enlarged text.
export default async function progressAccessibility(page,base) {
  const by=id=>page.locator('#'+id)
  const press=key=>page.keyboard.press(key)
  const dialog=by('history')
  const rows=by('history-trends').getByRole('toolbar')
  await page.goto(base+'?seed=fixed')
  await by('startup').waitFor({state:'hidden'})
  await by('exercise').selectOption('koivula-right')
  for(let n=0;n<2;n++) {
    await by('primary').click()
    await by('speed').waitFor()
    await page.keyboard.down('ArrowUp')
    await by('review').waitFor()
    await page.keyboard.up('ArrowUp')
    await by('history-save-status').waitFor({state:'hidden'})
  }
  await page.reload()
  await by('startup').waitFor({state:'hidden'})
  const check=await accessibilityChecks(page)
  const review=new Set()
  const results=[]
  for(const [language,width,zoom] of [['fi',320,100],['sv',320,130],['en',1024,100]]) {
    await page.setViewportSize({width,height:600})
    await page.evaluate(percent=>{document.documentElement.style.fontSize=percent+'%'},zoom)
    await by('open-settings').click()
    await by('settings-language').selectOption(language)
    await press('Escape')
    await by('open-history').focus()
    await press('Enter')
    await by('history-practice').waitFor()
    const count=await rows.count()
    assert.ok(count>=2)
    const repeated=by('history-recurring')
    if(!await repeated.evaluate(node=>node.open)) await repeated.locator('summary').press('Enter')
    const links=repeated.locator('li').first().getByRole('button')
    assert.equal(await links.count(),2)
    for(const button of await links.all()) {
      await checkContrast(button)
      for(const field of await button.locator('span, small').all()) await checkContrast(field,true)
    }
    assert.ok(await dialog.evaluate(node=>node.scrollWidth===node.clientWidth))
    await by('history-practice').focus()
    for(let i=0;i<count;i++) {
      const row=rows.nth(i),grades=row.getByRole('button')
      assert.equal(await grades.count(),2)
      await press('Tab')
      assert.ok(await grades.first().evaluate(node=>node===document.activeElement))
      await checkContrast(grades.first())
      await checkContrast(grades.first(),true)
      await press('ArrowRight')
      assert.ok(await grades.last().evaluate(node=>node.matches(':focus-visible')))
      const preview=dialog.locator('.history-preview:visible')
      await checkContrast(preview,true)
      const visible=await preview.evaluate(async node=>{
        await new Promise(requestAnimationFrame)
        const box=node.closest('dialog').getBoundingClientRect()
        const row=node.closest('tr').getBoundingClientRect()
        return row.top>=box.top && row.bottom<=box.bottom && node.scrollWidth<=node.clientWidth
      })
      assert.ok(visible,language+' row '+i+' clipped')
    }
    await press('Tab')
    assert.ok(await by('history-drive').evaluate(node=>node===document.activeElement))
    await press('Shift+Tab')
    const last=rows.last().getByRole('button').last()
    assert.ok(await last.evaluate(node=>node===document.activeElement))
    for(const rule of await check(language,{recheckContrast:true,measureText:el=>checkContrast(el,true)}))review.add(rule)
    await press('ArrowLeft')
    const target=await rows.last().getByRole('button').first().getAttribute('data-drive')
    await press('Space')
    assert.equal(await by('history-drive').inputValue(),target)
    // Switch from the keyboard to the mouse. A focus change on pointerdown
    // must not move a lower row out from under the pointer before the click.
    await by('history-practice').focus()
    await press('Tab')
    const next=rows.nth(1).getByRole('button').last()
    await next.scrollIntoViewIfNeeded()
    const box=await next.boundingBox()
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
    assert.equal(await by('history-drive').inputValue(),await next.getAttribute('data-drive'))
    assert.equal(await dialog.locator('.history-preview:visible').count(),0)
    await press('Escape')
    await dialog.waitFor({state:'hidden'})
    assert.ok(await by('open-history').evaluate(node=>node===document.activeElement))
    results.push({language,width,zoom,count})
  }
  assert.ok(!review.has('color-contrast'),'Unresolved progress contrast')
  return {results,manualReview:[...review]}
}
