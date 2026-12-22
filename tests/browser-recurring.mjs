import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// Three observations coincide on departure. Delaying the second drive lets
// us detect both a wrong event on the right tick and a wrong source drive.
export default async function recurring(page,base) {
  const {by,ready,click,language,reload}=await replayBrowser(page)
  const panel=by('history-recurring'), groups=panel.locator('li')
  const rows=by('rule-events').locator('li>button:first-child')
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await by('exercise').selectOption('koivula-departure')
  async function depart(delay) {
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(n=>{window.advance();for(let i=0;i<n;i++)window.advance(8)},delay)
    await page.keyboard.down('ArrowUp')
    await page.evaluate(()=>{for(let i=0;i<180 && document.getElementById('review').hidden;i++)window.advance(8)})
    await page.keyboard.up('ArrowUp')
    await rows.first().waitFor()
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  }
  await depart(0)
  await click('open-history')
  await by('history-content').waitFor()
  assert.ok(await panel.isHidden())
  await page.keyboard.press('Escape')
  await depart(15)
  const titles=(await rows.allTextContents()).slice(0,3).map(row=>row.split(' · ').slice(1).join(' · '))
  assert.equal(new Set(titles).size,3)
  for(const [locale,heading,recording,width] of [
    ['en','Recurring observations','Replay',900],['fi','Toistuvat havainnot','Uusinta',320],['sv','Återkommande observationer','Repris',390]
  ]){
    await reload()
    await page.setViewportSize({width,height:720})
    await language(locale)
    await click('open-history')
    await panel.waitFor()
    const summary=panel.locator('summary')
    assert.ok((await summary.textContent()).startsWith(heading))
    await summary.focus()
    await page.keyboard.press('Enter')
    assert.ok(await panel.evaluate(node=>node.open))
    const ids=await by('history-drive').locator('option').evaluateAll(nodes=>nodes.map(node=>node.value))
    assert.equal(ids.length,2)
    if(locale==='en') assert.deepEqual((await groups.locator('h4').allTextContents()).slice(0,3),titles)
    assert.ok(await by('history').evaluate(node=>node.scrollWidth<=node.clientWidth))
    if(process.env.ROUTE_SCREENSHOTS){
      await panel.evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/recurring-'+locale+'.png'})
    }
    for(const [i,drive] of [[2,1],[0,0],[1,1]]){
      const group=groups.nth(i), button=group.locator('button').nth(drive)
      assert.equal(await group.locator('button').count(),2)
      const title=await group.locator('h4').textContent()
      assert.equal(await group.locator('h4').getAttribute('lang'),locale)
      assert.ok((await button.textContent()).includes(recording))
      await button.focus()
      await page.keyboard.press('Enter')
      await by('replay-tools').waitFor()
      assert.equal(await by('timeline').inputValue(),drive===0?'130':'10')
      assert.equal(await rows.nth(i).getAttribute('aria-current'),'true')
      assert.ok((await rows.nth(i).textContent()).endsWith(title))
      await click('primary')
      await page.waitForFunction(()=>document.activeElement?.closest('#history-recurring')!==null,null,{polling:25})
      assert.ok(await button.evaluate(node=>node===document.activeElement))
      assert.equal(await by('history-drive').inputValue(),ids[drive])
      assert.equal(await button.getAttribute('aria-current'),'true')
      assert.equal(await group.locator('button[aria-current=true]').count(),1)
    }
  }
  // The replay may be evicted while Progress is open. Keep the written row
  // accessible and reflect its availability in every recurring group.
  const oldest=await by('history-drive').locator('option').last().getAttribute('value')
  await page.evaluate(async id=>{
    const db=await new Promise(ok=>{const open=indexedDB.open('ajovuoro');open.onsuccess=()=>ok(open.result)})
    const tx=db.transaction('drive-replays','readwrite')
    tx.objectStore('drive-replays').delete(id)
    await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)})
    db.close()
  },oldest)
  const written=groups.nth(2).locator('button').last()
  await written.press('Enter')
  await page.waitForFunction(()=>document.activeElement===document.querySelectorAll('#saved-events li')[2],null,{polling:25})
  assert.equal(await by('history-drive').inputValue(),oldest)
  assert.ok((await written.textContent()).includes('Återkoppling'))
  await groups.first().locator('button').last().press('Enter')
  assert.ok(await by('saved-events').locator('li').first().evaluate(node=>node===document.activeElement))
  assert.ok(await by('history-replay').isHidden())
  return {drives:2,simultaneous:3,locales:3,links:9,eviction:true}
}
