import assert from 'node:assert/strict'
import {accessibilityChecks} from './accessibility.mjs'

export default async function settingsAccessibility(page,base) {
  await page.setViewportSize({width:320,height:680})
  await page.goto(base)
  await page.locator('#startup').waitFor({state:'hidden'})
  const check=await accessibilityChecks(page)
  const by=id=>page.locator('#'+id)
  const press=key=>page.keyboard.press(key)
  const focused=locator=>locator.evaluate(el=>el===document.activeElement)
  async function checkFocus(locator) {
    const result=await locator.evaluate(async el=>{
      await new Promise(requestAnimationFrame)
      const dialog=el.closest('dialog'), bounds=dialog.getBoundingClientRect()
      const rect=el.getBoundingClientRect(), style=getComputedStyle(el)
      const width=parseFloat(style.outlineWidth), ring=width+parseFloat(style.outlineOffset)
      const label=el.closest('.key-pair')?.previousElementSibling
      return {
        focused:document.activeElement===el && el.matches(':focus-visible'),
        outline:width>=2 && style.outlineStyle!=='none',
        inside:rect.top-ring>=bounds.top+dialog.clientTop-1 && rect.bottom+ring<=bounds.top+dialog.clientTop+dialog.clientHeight+1 &&
          rect.left-ring>=bounds.left && rect.right+ring<=bounds.right,
        label:!label || label.getBoundingClientRect().top>=bounds.top,
      }
    })
    assert.deepEqual(result,{focused:true,outline:true,inside:true,label:true},locator+' '+JSON.stringify(result))
  }
  const review=new Set()
  const labels={fi:'Ratin ja polkimien lukemat',sv:'Ratt- och pedalvärden',en:'Wheel and pedal readings'}
  for(const [language,label] of Object.entries(labels)) {
    await by('open-settings').focus()
    await press('Enter')
    await by('settings').waitFor()
    assert.ok(await focused(page.locator('#settings form[method=dialog] button')))
    await by('settings-language').selectOption(language)
    for(const id of ['keyboard-panel','gamepad-panel','wheel-panel']) {
      const summary=by(id+' summary')
      await summary.focus()
      if(!await by(id).evaluate(node=>node.open)) await press('Enter')
      assert.equal(await by(id).evaluate(node=>node.open),true)
      await checkFocus(summary)
      assert.ok(await by('settings').evaluate(el=>el.scrollWidth<=el.clientWidth+1),language+' '+id+' overflows')
      for(const rule of await check(language+' '+id,{recheckContrast:true})) review.add(rule)
      if(id==='keyboard-panel') {
        const overflow=await by('key-list').evaluate(list=>[...list.children]
          .filter(row=>row.scrollWidth>row.clientWidth+1).map(row=>row.querySelector('label').textContent))
        assert.deepEqual(overflow,[])
        assert.ok(await by('binding-horn-2').getAttribute('aria-label'))
        const keys=await by('key-list select').all()
        for(const key of keys) {
          await press('Tab')
          await checkFocus(key)
        }
        await press('Tab')
        await checkFocus(by('reset-keys'))
        for(const key of keys.reverse()) {
          await press('Shift+Tab')
          await checkFocus(key)
        }
      } else if(id==='wheel-panel') {
        const readings=page.getByRole('group',{name:label,exact:true})
        assert.equal(await readings.count(),1)
        assert.equal(await readings.getAttribute('aria-live'),null)
        await press('Tab')
        await checkFocus(by('wheel-capture'))
      }
    }
    await press('Escape')
    await by('settings').waitFor({state:'hidden'})
    assert.ok(await focused(by('open-settings')))
  }
  assert.ok(!review.has('color-contrast'),'Unresolved settings contrast')
  return {languages:Object.keys(labels),manualReview:[...review]}
}
