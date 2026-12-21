import assert from 'node:assert/strict'
import { accessibilityChecks } from './accessibility.mjs'
import { checkReadable } from './playback-visibility.mjs'

export default async function sharingControls(root,base) {
  // The network gates below must see the actual requests even on engines
  // where a controlling service worker bypasses Playwright's routing.
  const context=await root.context().browser().newContext({serviceWorkers:'block'})
  try {return await exercise(await context.newPage(),base)}
  finally {await context.close()}
}

async function exercise(page,base) {
  page.setDefaultTimeout(10000)
  const by=id=>page.locator('#'+id)
  const sync=name=>by('sync-'+name)
  const key=name=>page.keyboard.press(name)
  const status=sync('status'),code=sync('code'),link=sync('share-url')
  const summary=page.locator('#lesson-sync summary')
  async function focused(name) {
    const target=sync(name)
    const active=await page.evaluate(()=>document.activeElement.id||document.activeElement.tagName)
    assert.equal(active,'sync-'+name,'Expected focus on sync-'+name+', got '+active)
    await checkReadable(target)
  }
  async function action(name,expected) {
    await sync(name).focus()
    await key('Enter')
    await page.waitForFunction(()=>!document.querySelector('#lesson-sync [aria-busy=true]'))
    await focused(expected)
    assert.ok((await status.textContent()).length>0)
  }
  async function layout() {
    const overflow=await by('settings').evaluate(dialog=>{
      if(dialog.scrollWidth<=dialog.clientWidth+1)return []
      const right=dialog.getBoundingClientRect().left+dialog.clientWidth
      return [dialog.scrollWidth-dialog.clientWidth,...[...dialog.querySelectorAll('*')]
        .filter(el=>el.getBoundingClientRect().right+dialog.scrollLeft>right+1).map(el=>el.id||el.tagName)]
    })
    assert.deepEqual(overflow,[])
  }
  await page.goto(base)
  await by('startup').waitFor({state:'hidden'})
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
  const audit=await accessibilityChecks(page),review=new Set()
  const endpoint='**/api/lesson-sync/instructor-link'
  async function delayedAction(name,tab,next) {
    let release,requests=0
    const gate=new Promise(resolve=>{release=resolve})
    await page.route(endpoint,async route=>{requests++;await gate;await route.continue()})
    await sync(name).focus()
    try {
      await Promise.all([page.waitForRequest(endpoint),key('Enter')])
      await focused(name)
      assert.equal(await sync(name).getAttribute('aria-disabled'),'true')
      assert.equal(await sync(name).getAttribute('aria-busy'),'true')
      assert.ok((await status.textContent()).endsWith('…'))
      await key('Enter')
      await key(tab)
      await focused(next)
    } finally { release() }
    await page.waitForFunction(()=>!document.querySelector('#lesson-sync [aria-busy=true]'))
    await page.unroute(endpoint)
    assert.equal(requests,1)
  }
  for(const [language,zoom] of [['sv',130],['fi',100],['en',130]]) {
    await page.setViewportSize({width:320,height:640})
    await page.evaluate(zoom=>{document.documentElement.style.fontSize=zoom+'%'},zoom)
    await by('open-settings').click()
    await by('settings-language').selectOption(language)
    await summary.focus()
    if (!await by('lesson-sync').evaluate(node=>node.open)) await key('Enter')
    await key('Tab')
    await focused('create')
    await layout()
    await action('create','code')
    const account=await code.inputValue()
    assert.equal(account.length,32)
    assert.equal(await code.getAttribute('type'),'password')
    await code.fill('short')
    await action('share','code')
    assert.equal(await code.getAttribute('aria-invalid'),'true')
    assert.match(await code.getAttribute('aria-describedby'),/sync-status/)
    await code.fill(account)
    assert.equal(await code.getAttribute('aria-invalid'),'false')
    if(language==='sv'){
      // Well-formed but unknown account, then temporary loss of service.
      await code.fill((account.startsWith('a')?'b':'a')+account.slice(1))
      await action('share','code')
      assert.equal(await code.getAttribute('aria-invalid'),'true')
      await code.fill(account)
      await page.route(endpoint,route=>route.fulfill({status:503}))
      await action('share','status')
      assert.ok(await link.isHidden())
      assert.equal(await code.getAttribute('aria-invalid'),'false')
      await page.unroute(endpoint)
    }
    await action('merge','status')
    await layout()

    // Pause a real request and move elsewhere before the reply. A repeated
    // Enter must neither create another link nor move focus on completion.
    await delayedAction('share','Shift+Tab','reveal')
    await link.waitFor()
    await focused('reveal')
    await action('share','share-url')
    const selected=()=>link.evaluate(el=>!!el.value && el.selectionStart===0 && el.selectionEnd===el.value.length)
    assert.ok(await selected())
    await key('Tab')
    await focused('copy-share')
    await key('Enter')
    await focused('share-url')
    assert.ok(await selected())
    await layout()
    for(const rule of await audit(language,{recheckContrast:true}))review.add(rule)

    page.once('dialog',dialog=>dialog.dismiss())
    await sync('revoke').press('Enter')
    await focused('revoke')
    assert.ok(await link.isVisible())
    page.once('dialog',dialog=>dialog.accept())
    if(language==='en'){
      // The URL disappears on success, so it cannot retain focus.
      await delayedAction('revoke','Tab','share-url')
      await focused('status')
    } else await action('revoke','status')
    assert.ok(await link.isHidden())
    assert.equal(await link.inputValue(),'')
    assert.equal(await sync('preview').getAttribute('href'),null)
    page.once('dialog',dialog=>dialog.accept())
    await action('delete','status')
    assert.equal(await code.inputValue(),'')
    await layout()
    await key('Escape')
  }
  assert.ok(!review.has('color-contrast'))
  return {languages:3,delayedReply:true,duplicateGuard:true,manualCopy:true,revocation:true,manualReview:[...review]}
}
