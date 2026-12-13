import assert from 'node:assert/strict'

export async function replayBrowser(page) {
  await page.setViewportSize({width:800,height:620})
  await page.addInitScript(()=>{
    let time=0,pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.advance=(ticks=1)=>{
      time+=ticks*(1000/60+0.000001)
      const callbacks=pending
      pending=[]
      callbacks.forEach(fn=>fn(time))
    }
  })
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const text=id=>by(id).textContent()
  const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
  async function language(value) {
    await click('open-settings')
    await by('settings-language').selectOption(value)
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  async function seek(label,expected) {
    const option=by('observations').locator('option').filter({hasText:label})
    assert.equal(await option.count(),1,await text('observations'))
    const tick=await option.getAttribute('value')
    await by('observations').selectOption(tick)
    await page.evaluate(()=>window.advance())
    assert.equal(await by('timeline').inputValue(),tick)
    assert.match(await text('timestamp'),expected)
    return Number(tick)
  }
  async function reload() {
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await ready()
  }
  async function savedReplay() {
    await reload()
    await click('open-history')
    // History reads IndexedDB before it selects a drive. A DOM click skips visibility checks.
    await by('history-replay').waitFor()
    await click('history-replay')
    await by('replay-tools').waitFor()
  }
  return {by,click,text,ready,language,seek,reload,savedReplay}
}
