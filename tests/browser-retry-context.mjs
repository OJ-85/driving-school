import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function retryContext(page,base) {
  const {by,text,ready,click,savedReplay}=await replayBrowser(page)
  await page.goto(base)
  await ready()
  await by('exercise').selectOption('koivula-school-zone')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await page.evaluate(()=>window.advance())
  await page.keyboard.down('ArrowUp')
  await page.evaluate(()=>{for(let i=0;i<56;i++)window.advance(8)})
  await page.keyboard.up('ArrowUp')
  await by('review').waitFor()
  const retry=by('rule-events').locator('button[aria-describedby]')
  assert.equal(await retry.count(),4)
  const select=button=>button.evaluate(node=>node.click())
  const configure=async language=>{
    await click('open-settings')
    if(language)await by('settings-language').selectOption(language)
    // The dialog dispatches close asynchronously, triggering a second render.
    await by('settings').evaluate(dialog=>new Promise(resolve=>{
      dialog.addEventListener('close',()=>resolve(true),{once:true})
      dialog.querySelector('form[method=dialog] button').click()
    }))
  }
  async function check(lang,title,description){
    assert.equal(await by('drive-panel').getAttribute('data-mode'),'paused')
    assert.equal(await text('title'),title)
    assert.equal(await by('description').getAttribute('lang'),lang)
    assert.match(await text('description'),description)
  }
  await select(retry.last())
  const fi=()=>check('fi','Harjoittele ennen virhettä',/2,2 s.*Nopeusrajoitus ylittyi · 40 km\/h.*4 s myöhemmin/)
  await fi()
  await configure()
  await fi()
  await configure('en')
  await check('en','Practise from before the error',/2\.2 s.*Speed limit exceeded · 40 km\/h.*4 s later/)
  await click('primary')
  await page.evaluate(()=>window.advance(6))
  await click('primary')
  assert.doesNotMatch(await text('description'),/occurred|Speed limit exceeded/)
  await savedReplay()
  await select(retry.last())
  await configure('sv')
  await check('sv','Öva från tiden före felet',/2,2 s.*Hastighetsgränsen överskreds · 40 km\/h.*4 s senare/)
  await configure('fi')
  await fi()
  await savedReplay()
  await select(retry.nth(2))
  await configure('en')
  await check('en','Practise from before the error',/Too fast near the children/)
  await savedReplay()
  await select(retry.first())
  await configure()
  await check('en','Practise from before the error',/paused at 0 s.*Speed limit exceeded · 40 km\/h.*0\.8 s later/)
  await click('restart-drive')
  await click('primary')
  assert.doesNotMatch(await text('description'),/occurred|Speed limit exceeded/)
  return {events:4,settings:true,saved:true,fromStart:true}
}
