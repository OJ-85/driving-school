import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function reverseCorner(page,base) {
  const {by,click,text,ready,language,seek,reload,savedReplay}=await replayBrowser(page)
  await page.setViewportSize({width:1060,height:840})
  await page.goto(base)
  await ready()
  await language('en')
  async function drive(turn) {
    assert.equal(await by('exercise').inputValue(),'course-reverse-corner')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    assert.equal(await text('title'),'Reversing around a corner')
    await click('primary')
    const prompts=await page.evaluate(turn=>{
      const get=id=>document.getElementById(id)
      const held=new Set()
      function key(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      function tap(code) {
        key(code,true)
        window.advance()
        key(code,false)
      }
      window.advance()
      tap('Digit2')
      tap('KeyE')
      key('ArrowDown',true)
      tap('Digit6')
      key('ArrowDown',false)
      const prompts=new Set()
      for (let frame=0;frame<190 && get('review').hidden;frame++) {
        const cue=get('description').textContent
        prompts.add(cue)
        if (cue.includes('selecting P')) {
          key('ArrowUp',false)
          key('ArrowDown',true)
          for(let i=0;i<6;i++) window.advance(8)
          tap('Digit5')
          break
        }
        key('KeyD',turn && cue.includes('(D)'))
        key('KeyA',turn && cue.includes('(A)'))
        key('ArrowUp',Number(get('speed').textContent)<8)
        window.advance(8)
      }
      for (const code of held) key(code,false)
      if (get('review').hidden) throw Error('Unfinished reverse turn. Last cue '+get('description').textContent)
      return [...prompts].join(' ')
    },turn)
    assert.match(prompts,/Reverse slowly/)
    assert.match(prompts,/Steer right/)
  }
  await by('exercise').selectOption('course-reverse-corner')
  await drive(true)
  assert.match(await text('feedback-body'),/reversed around the corner/)
  assert.equal(await text('rule-events'),'')
  await click('review')
  const entry=await seek('Passed gate 1',/R · /)
  const turn=await seek('Halfway through the turn',/45°/)
  assert.equal(await text('camera'),'Switch to driver view')
  assert.match(await text('shared-reading'),/^Nearest cone · /)
  assert.equal(await by('manoeuvre-routes').getAttribute('display'),'inline')
  if (process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/reverse-corner.png'})
  const exit=await seek('Passed gate 2',/R · /)
  const parked=await seek('Whole car inside the blue bay',/R · /)
  assert.ok(entry<turn && turn<exit && exit<parked && parked<await seek('P selected',/P · /))
  assert.ok(await seek('Over the right shoulder',/Over the right shoulder/)<entry)
  assert.match(await text('camera'),/overhead/)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await seek('Port 1 passerad',/R · /),entry)
  assert.equal(await seek('Halvvägs i svängen',/45°/),turn)
  assert.equal(await seek('Port 2 passerad',/R · /),exit)
  assert.equal(await seek('Hela bilen i den blå rutan',/R · /),parked)
  await language('en')
  await reload()
  await page.locator('#guided-mode:enabled:not([aria-busy="true"])').waitFor({state:'attached'})
  await click('guided-mode')
  for (let lesson=2;lesson<=4;lesson++) {
    await page.locator('#lesson-skip summary').evaluate(node=>node.click())
    await click('skip-lesson')
    await page.waitForFunction(n=>document.getElementById('lesson').value===String(n),lesson,{polling:25})
  }
  await by('lesson-language').selectOption('en')
  const extra=by('lesson-extras').locator('button').filter({hasText:'Reversing around a corner'})
  assert.match(await extra.textContent(),/Completed/)
  await extra.evaluate(node=>node.click())
  await drive(false)
  assert.match(await text('feedback-body'),/hit a cone/)
  assert.match(await text('rule-events'),/Cone contact/)
  await click('review')
  const closest=by('junction-guide').locator('[data-moment=closest]')
  await closest.evaluate(node=>node.click())
  await page.evaluate(()=>window.advance())
  assert.equal(await by('timeline').inputValue(),await by('timeline').getAttribute('max'))
  assert.match(await closest.textContent(),/Smallest gap · 0\.00 m/)
  assert.equal(await text('shared-reading'),'Cone contact')
  assert.equal(await text('junction-caption'),'Cone contact')
  return {entry,turn,exit,parked,missedTurn:true,contact:await by('timeline').inputValue()}
}
