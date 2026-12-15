import assert from 'node:assert/strict'

export default async function physicsRetry(root,base) {
  const context=await root.context().browser().newContext({serviceWorkers:'block'})
  try {
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    const by=id=>page.locator('#'+id)
    const status=by('physics-loading'),retry=by('retry-physics'),primary=by('primary')
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    const language=async code=>{
      await by('open-settings').click()
      await by('settings-language').selectOption(code)
      await page.keyboard.press('Escape')
    }
    let script=0,wasm=0,release
    const first=new Promise(resolve=>{release=resolve})
    await page.route('**/assets/rapier-*.js',route=>{script++;return route.continue()})
    await page.route('**/assets/rapier*.wasm',route=>{
      wasm++
      if(wasm===1) return release(route)
      if(wasm===2) return route.fulfill({status:503,body:'Unavailable'})
      return route.continue()
    })
    await page.goto(base)
    await by('startup').waitFor({state:'hidden'})
    assert.equal(script,0)
    await by('exercise').selectOption('course-steering')
    await status.waitFor()
    assert.equal(await status.innerText(),'Ladataan törmäystunnistusta…')
    const pending=await first
    assert.ok(await primary.isDisabled())
    assert.ok(await retry.isHidden())
    await language('sv')
    assert.equal(await status.innerText(),'Laddar kollisionsdetektering…')
    await pending.abort('failed')
    await retry.waitFor()
    assert.equal(await retry.innerText(),'Försök ladda igen')
    assert.equal(await status.innerText(),'Det gick inte att ladda kollisionsdetekteringen.')
    await language('en')
    assert.equal(await status.innerText(),'Could not load collision detection.')
    assert.equal(await retry.innerText(),'Retry download')
    assert.equal(wasm,1,'Changing language must not retry the download')
    const tryAgain=async()=>{
      await retry.focus()
      await page.keyboard.press('Enter')
    }
    await tryAgain()
    await retry.waitFor()
    assert.equal(wasm,2)
    assert.ok(await primary.isDisabled())
    assert.ok(await retry.evaluate(node=>node===document.activeElement))
    await language('fi')
    assert.equal(await status.innerText(),'Törmäystunnistuksen lataaminen epäonnistui.')
    assert.equal(await retry.innerText(),'Yritä latausta uudelleen')
    await tryAgain()
    await status.waitFor({state:'hidden'})
    assert.equal(await by('exercise').inputValue(),'course-steering')
    assert.ok(await retry.isHidden())
    assert.ok(await primary.isEnabled())
    assert.ok(await primary.evaluate(node=>node===document.activeElement))
    await page.keyboard.press('Enter')
    await by('mirror-right').waitFor()
    assert.equal(await by('drive-panel').getAttribute('data-mode'),'drive')
    assert.deepEqual({script,wasm},{script:1,wasm:3})
    assert.deepEqual(errors,[])
    return {script,wasm,recovered:true}
  } finally {await context.close()}
}
