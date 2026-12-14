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
  const review=new Set()
  const labels={fi:'Ratin ja polkimien lukemat',sv:'Ratt- och pedalvärden',en:'Wheel and pedal readings'}
  for(const [language,label] of Object.entries(labels)) {
    await by('open-settings').focus()
    await press('Enter')
    await by('settings').waitFor()
    assert.ok(await focused(page.locator('#settings form[method=dialog] button')))
    await by('settings-language').selectOption(language)
    for(const id of ['keyboard-panel','wheel-panel']) {
      const summary=by(id+' summary')
      await summary.focus()
      if(!await by(id).evaluate(node=>node.open)) await press('Enter')
      assert.equal(await by(id).evaluate(node=>node.open),true)
      for(const rule of await check(language+' '+id)) review.add(rule)
      if(id==='keyboard-panel') {
        const overflow=await by('key-list').evaluate(list=>[...list.children]
          .filter(row=>row.scrollWidth>row.clientWidth+1).map(row=>row.querySelector('label').textContent))
        assert.deepEqual(overflow,[])
        assert.ok(await by('binding-horn-2').getAttribute('aria-label'))
      } else {
        const readings=page.getByRole('group',{name:label,exact:true})
        assert.equal(await readings.count(),1)
        assert.equal(await readings.getAttribute('aria-live'),null)
      }
    }
    await press('Escape')
    await by('settings').waitFor({state:'hidden'})
    assert.ok(await focused(by('open-settings')))
  }
  return {languages:Object.keys(labels),manualReview:[...review]}
}
