import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function inspectionMirrors(page,base) {
  const {by,click,text,ready,language,savedReplay}=await replayBrowser(page)
  await page.addInitScript(()=>{
    const random=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===1 ? a.fill(4) : random(a)
  })
  const act=name=>page.locator('[data-cabin="'+name+'"]').evaluate(node=>{node.click();window.advance()})
  const look=async key=>{
    await page.keyboard.down(key)
    await page.evaluate(()=>window.advance())
    await page.keyboard.up(key)
  }
  const open=async id=>{
    await page.goto(base)
    await ready()
    await by('exercise').selectOption(id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>window.advance())
    await act('door')
    await act('belt')
    await act('seat-low')
    await look('1')
    await act('seat-high')
    await look('2')
  }
  await open('course-inspection')
  await act('finish')
  const items='vasen sivupeili, oikea sivupeili'
  assert.equal(await text('feedback-body'),'Tarkastuksesta puuttui · '+items)
  assert.ok((await text('improvement')).includes(items))
  await language('en')
  await savedReplay()
  assert.equal(await text('feedback-body'),'Checks missed · left side mirror, right side mirror')
  assert.match(await text('improvement'),/left side mirror, right side mirror/)
  await open('course-technical-inspection')
  await look('3')
  for(let i=0;i<4;i++){
    await act('inspect-component')
    await act(i===0?'hold-component':'approve-component')
  }
  await act('finish')
  assert.match(await text('feedback-body'),/left side mirror/)
  assert.doesNotMatch(await text('improvement'),/right side mirror/)
  await language('sv')
  await savedReplay()
  assert.match(await text('feedback-body'),/vänster sidospegel/)
  assert.match(await text('improvement'),/vänster sidospegel/)
  assert.doesNotMatch(await text('improvement'),/höger sidospegel/)
  return {afterSeatChange:2,technical:1}
}
