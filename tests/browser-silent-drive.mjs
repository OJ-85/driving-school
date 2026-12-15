import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function silentDrive(page,base) {
  const {by,text,click,ready}=await replayBrowser(page)
  const prefs={version:1,volume:0,indicators:true,driving:true,navigation:false,instructor:true}
  await page.addInitScript(saved=>{
    Object.defineProperty(window,'AudioContext',{value:undefined})
    localStorage.setItem('ajovuoro.media',JSON.stringify(saved))
  },prefs)
  await page.setViewportSize({width:360,height:780})
  await page.goto(base)
  await ready()
  await click('open-settings')
  for(const [language,notice,preview] of [
    ['en','cannot play driving sounds','Show a sample direction'],
    ['sv','saknar stöd för körljud','Visa en exempelanvisning'],
    ['fi','ei tue pelin ajoääniä','Näytä esimerkkiohje'],
  ]) {
    await by('settings-language').selectOption(language)
    await by('audio-panel').evaluate(panel=>{panel.open=true})
    assert.ok(await by('audio-unavailable').isVisible())
    assert.ok((await text('audio-unavailable')).includes(notice))
    assert.equal(await text('sample-voice'),preview)
    for(const id of ['sound-driving','sound-instructor','sound-indicators']) {
      assert.ok(await by(id).isDisabled())
      assert.ok(await by(id).isChecked())
    }
    assert.ok(await by('road-captions').isEnabled())
    await click('sample-voice')
    assert.ok(await by('voice-sample-caption').isVisible())
    assert.ok((await text('voice-sample-caption')).includes('Koivu'))
  }
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('ajovuoro.media'))),prefs)
  await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  await click('free-mode')
  await by('free-destination').selectOption('1')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await page.evaluate(()=>{window.advance();window.advance(3)})
  assert.ok(await by('road-caption').isVisible())
  assert.match(await by('road-caption').innerText(),/vasemmalle Torikadulle/)
}
