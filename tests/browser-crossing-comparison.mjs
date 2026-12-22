import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'
import {visibleExplanation} from './browser-junction-guide.mjs'

export default async function crossingComparison(page,base) {
  const {by,text,ready,click,language,reload,savedReplay}=await replayBrowser(page)
  const moment=key=>by('junction-guide').locator('[data-moment="'+key+'"]')
  const tick=async()=>Number(await by('timeline').inputValue())
  const draw=()=>page.evaluate(()=>window.advance())
  const jump=async key=>{
    await moment(key).evaluate(node=>{node.click();window.advance()})
    return tick()
  }
  const state=()=>Promise.all([tick(),text('title'),text('rule-events'),text('junction-phase'),
    text('shared-reading'),text('camera'),by('replay-speed').inputValue()])
  async function drive(id) {
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{
      window.advance()
      const key=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'ArrowUp',bubbles:true}))
      key('keydown')
      for(let i=0;i<165 && document.getElementById('review').hidden;i++)window.advance(8)
      key('keyup')
    })
    await by('review').waitFor()
    await click('review')
    await draw()
  }
  async function compare(note,check) {
    const original=await state()
    await by('compare-junction').press('Enter')
    await draw()
    assert.match(await text('comparison-note'),note)
    assert.ok(await by('feedback').isHidden())
    assert.ok(await by('jump').isHidden())
    for(const key of ['pass','yield','contact','nearMiss','mist','speed']) assert.equal(await moment(key).count(),0,key)
    await check()
    assert.ok(await jump('pavement')<await jump('entry'))
    await click('compare-junction')
    await draw()
    assert.equal(await text('comparison-note'),'')
    assert.ok(await by('feedback').isVisible())
    assert.deepEqual(await state(),original)
    assert.equal(await page.evaluate(()=>document.activeElement.id),'compare-junction')
  }
  await page.setViewportSize({width:1320,height:840})
  await page.goto(base+'?seed=fixed')
  await ready()
  await language('en')
  await drive('koivula-stopped-at-crossing')
  const missed=await jump('pass')
  await by('replay-speed').selectOption('0.5')
  let clear
  await compare(/van hides the pedestrian/,async()=>{
    assert.match(await text('title'),/same crossing/)
    const blocked=await jump('lookRight')
    assert.ok(await by('sight-end').getAttribute('d'))
    const visible=await jump('visible')
    clear=await jump('lookClear')
    assert.ok(blocked<visible && visible<clear)
    assert.equal(await by('sight-end').getAttribute('d'),'')
    assert.match(await text('junction-phase'),/no longer hides/)
    await visibleExplanation(page)
    if(process.env.CROSSING_SCREENSHOTS) await page.screenshot({path:'output/crossing-compare.png'})
    const stopped=await jump('stopped'),recheck=await jump('lookStopped')
    assert.match(await text('shared-reading'),/^Yellow car · 0 km\/h/)
    assert.match(await text('junction-phase'),/stationary beside the van/)
    assert.ok(clear<stopped && stopped<recheck && recheck<await jump('passed'))
    await by('timeline').evaluate(node=>{
      node.value=node.max
      node.dispatchEvent(new Event('input'))
      window.advance()
    })
    assert.match(await text('junction-phase'),/Your result is unchanged/)
  })
  assert.equal(await jump('pass'),missed)
  await click('primary')
  await language('sv')
  await savedReplay()
  await page.setViewportSize({width:320,height:568})
  assert.equal(await jump('pass'),missed)
  await compare(/skåpbilen/,async()=>{
    assert.equal(await jump('lookClear'),clear)
    await jump('lookStopped')
    assert.match(await text('junction-phase'),/står stilla/)
    assert.match(await text('shared-reading'),/^Den gula bilen/)
    await visibleExplanation(page)
  })
  await reload()
  await language('fi')
  await drive('koivula-running-child')
  await jump('run')
  await compare(/lapsi lähtee/,async()=>{
    assert.ok(await jump('brake')<await jump('run'))
    assert.match(await text('shared-reading'),/^Keltainen auto/)
  })
  await reload()
  await language('en')
  await drive('koivula-pedestrian-slush')
  await jump('frontOn')
  await compare(/slippery patch/,async()=>{
    assert.ok(await jump('brake')<await jump('frontOn'))
    assert.ok(await jump('allOn')<await jump('approachStop'))
  })
  await reload()
  await drive('koivula-pedestrian-cold-start')
  await jump('mist')
  await compare(/demister/,async()=>{
    assert.match(await text('junction-phase'),/Warm air|Switch on the demister/)
    await jump('demisted')
    assert.match(await text('shared-reading'),/^Yellow car · 0 km\/h/)
  })
  return {missed,clear,languages:3,history:true,child:true,slush:true,demister:true}
}
