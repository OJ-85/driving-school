import assert from 'node:assert/strict'

// Force an unidentified adapter and a slow, incomplete encounter. This is
// a UI test only. Real performance runs use the browser's unmodified clock.
export default async function deviceFeedback(page,base) {
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,extension=gl.getExtension
    gl.getExtension=function(name) {
      return name==='WEBGL_debug_renderer_info'?null:extension.call(this,name)
    }
    const raf=window.requestAnimationFrame.bind(window)
    let time=1000
    performance.now=()=>time
    window.requestAnimationFrame=callback=>raf(()=>callback(time+=500))
  })
  const by=id=>page.locator('#device-'+id)
  const results=[]
  for(const [lang,adapter,pass,slow,mirrors] of [
    ['fi','Integroitua','Vastaantulevan','Alle 30','kolme peiliä'],
    ['sv','Integrerad','Mötet','Under 30','tre speglar'],
    ['en','Integrated','oncoming car','Below 30','update target'],
  ]) {
    await page.setViewportSize({width:1100,height:740})
    await page.goto(base+'?benchmark=1&lang='+lang)
    await by('exam').check()
    await by('start').click()
    await by('save').waitFor({timeout:45000})
    const status=await by('result').innerText()
    assert.ok(status.includes(adapter),status)
    assert.equal(await by('result').locator('div').count(),3)
    assert.ok(await by('result').evaluate(el=>document.activeElement===el))
    const issues=await by('table').locator('tbody td:nth-child(2)').allInnerTexts()
    assert.equal(issues.length,2)
    for(const text of issues) for(const reason of [pass,slow,mirrors]) assert.ok(text.includes(reason),text)
    await by('details').locator('summary').focus()
    await page.keyboard.press('Enter')
    assert.ok(await by('sample').isVisible())
    await by('sample').selectOption('1')
    assert.equal(await by('details').locator('tbody tr').count(),20)
    assert.equal(await by('details').locator('tbody td:first-of-type.below').count(),20)
    for(const width of [768,390,320,1100]) {
      await page.setViewportSize({width,height:790})
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert.ok(await by('table').evaluate(el=>el.scrollWidth<=el.clientWidth),lang+' '+width)
    }
    await by('start').click()
    await by('stop').click()
    await by('start').waitFor()
    for(const id of ['details','table','save']) assert.ok(await by(id).isHidden())
    assert.ok(!(await by('result').innerText()).includes(adapter))
    results.push(lang)
  }
  return {languages:results}
}
