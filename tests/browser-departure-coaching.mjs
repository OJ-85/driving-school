import assert from 'node:assert/strict'
import { replayBrowser } from './replay-browser.mjs'

export default async function departureCoaching(page,base) {
  const {by,text,ready,click}=await replayBrowser(page)
  const advance=ticks=>page.evaluate(n=>{
    while(n>0) { const step=Math.min(8,n); window.advance(step); n-=step }
  },ticks)
  const hold=async (key,ticks)=>{
    await page.keyboard.down(key)
    await advance(ticks)
    await page.keyboard.up(key)
    await advance(1)
  }
  async function settings(language,level) {
    await click('open-settings')
    await by('settings-language').selectOption(language)
    await page.locator('summary[data-media-text="instructor"]').evaluate(node=>{if(!node.parentElement.open) node.click()})
    await by('instructor-level').selectOption(level)
    if (language==='en' && level==='all') {
      await page.locator('#keyboard-panel summary').evaluate(node=>{if(!node.parentElement.open) node.click()})
      await by('binding-brake').selectOption('Space')
    }
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  const cue=async pattern=>{
    const prompt=await text('description')
    assert.match(prompt,pattern)
    assert.equal(await by('road-caption').locator('.caption-text').textContent(),prompt)
    assert.ok(await by('road-caption').evaluate(node=>node.scrollWidth<=node.clientWidth+1 && node.scrollHeight<=node.clientHeight+1),prompt)
  }
  await page.goto(base+'?seed=fixed')
  await ready()
  await settings('en','all')
  await by('exercise').selectOption('koivula-departure')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await advance(4)
  await cue(/rear-view mirror/)
  await hold('1',3)
  await cue(/left shoulder/)
  for(const [language,level,pattern] of [
    ['en','serious',/^Pull out of the bay into the right lane on Koivukatu\.$/],
    ['fi','off',/^Liity pysäköintitaskusta Koivukadun oikealle ajokaistalle\.$/],
    ['sv','all',/vänster axel/],
    ['en','all',/left shoulder/],
  ]) {
    await click('primary')
    await settings(language,level)
    await click('primary')
    await advance(3)
    await cue(pattern)
  }
  await hold('q',3)
  await hold('z',3)
  await cue(/Judge the approaching car.*Wait in the bay/)
  await hold('ArrowUp',27)
  await cue(/Stop in the bay \(Space/)
  await hold('Space',35)
  await cue(/Wait in the bay/)
  await advance(85)
  await cue(/alongside.*Wait in the bay/)
  await advance(75)
  await cue(/fully ahead.*Check once more/)
  await hold('ArrowUp',20)
  await cue(/^Steer left/)
  return {levels:3,languages:3,remappedBrake:true,stopped:true,resumed:true,roadCaptions:true}
}
