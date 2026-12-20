import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'

// A solo drive has no spoken lesson introduction covering the road captions.
export default async function laneCoaching(page,base) {
  const {by,text,ready,click}=await replayBrowser(page)
  const advance=async ticks=>page.evaluate(n=>{
    while(n>0) { const step=Math.min(8,n); window.advance(step); n-=step }
  },ticks)
  const press=async code=>{
    await page.keyboard.down(code)
    await advance(2)
    await page.keyboard.up(code)
    await advance(2)
  }
  async function check(pattern) {
    const cue=await text('description')
    assert.match(cue,pattern)
    assert.ok(await by('road-caption').isVisible())
    assert.equal(await by('road-caption').locator('.caption-text').textContent(),cue)
    assert.ok(await by('road-caption').evaluate(node=>node.scrollWidth<=node.clientWidth+1 && node.scrollHeight<=node.clientHeight+1),'Clipped road caption: '+cue)
  }
  async function settings(lang,level) {
    await click('open-settings')
    await by('settings-language').selectOption(lang)
    if (level) {
      await page.locator('summary[data-media-text="instructor"]').evaluate(node=>{if(!node.parentElement.open) node.click()})
      await by('instructor-level').selectOption(level)
    } else {
      await page.locator('#keyboard-panel summary').evaluate(node=>node.click())
      await by('binding-mirror-right').selectOption('Space')
    }
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await settings('en')
  await by('exercise').selectOption('koivula-lane-change-right')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await advance(3)
  await check(/alongside.*right mirror \(Space\)/)
  await press('1')
  await check(/right mirror \(Space\)/)
  await press('Space')
  await check(/right shoulder \(E\)/)
  await press('e')
  await check(/Signal right \(X\)/)
  await press('b')
  await check(/hazard lights \(B\)/)
  await press('b')
  await press('x')
  await check(/Keep signalling/)
  await advance(36)
  await check(/alongside/)
  await advance(80)
  await check(/gap to the car ahead/)
  await advance(100)
  await check(/^Steer right \(D\) only if/)
  await advance(100)
  await check(/right mirror again \(Space\)/)
  for(const [lang,level,pattern] of [
    ['en','serious',/^Aim for the right lane\./],
    ['fi','off',/^Tavoitteena oikea kaista\./],
    ['sv','all',/höger sidospegel igen \(Mellanslag\)/],
  ]) {
    await click('primary')
    await settings(lang,level)
    await click('primary')
    await advance(3)
    await check(pattern)
  }
  await press('Space')
  await check(/höger axel igen \(E\)/)
  await press('e')
  await check(/^Styr åt höger/)
  return {levels:3,languages:3,remappedMirror:true,hazards:true,renewedChecks:true,roadCaptions:true}
}
