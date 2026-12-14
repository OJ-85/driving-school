import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

export default async function threePoint(page,base) {
  const {by,click,text,ready,language,seek,reload,savedReplay}=await replayBrowser(page)
  await page.setViewportSize({width:1060,height:840})
  await page.goto(base)
  await ready()
  await language('en')
  async function drive(missRightShoulder) {
    await by('exercise').selectOption('course-three-point-turn')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    assert.equal(await text('title'),'Three-point turn')
    await click('primary')
    const prompts=await page.evaluate(miss=>{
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
      const prompts=new Set()
      let leg=''
      for (let frame=0;frame<220 && get('review').hidden;frame++) {
        const cue=get('description').textContent
        prompts.add(cue)
        if (cue[0]!==leg) {
          leg=cue[0]
          for (const code of held) key(code,false)
          key('ArrowDown',true)
          tap(leg==='2'?'Digit3':'Digit1')
          if (leg!=='2' || !miss) tap(leg==='2'?'KeyE':'KeyQ')
          if (leg==='1') tap('KeyZ')
          tap(leg==='2'?'Digit6':'Digit8')
          key('ArrowDown',false)
          continue
        }
        const stop=cue.includes('Stop now')
        key('KeyA',cue.includes('(A)'))
        key('KeyD',cue.includes('(D)') || (miss && leg==='2' && cue.includes('shoulder')))
        key('ArrowUp',!stop && Number(get('speed').textContent)<8)
        key('ArrowDown',stop)
        window.advance(8)
      }
      for(const code of held) key(code,false)
      if (get('review').hidden) throw Error('Turn unfinished. '+get('description').textContent)
      return [...prompts].join(' ')
    },missRightShoulder)
    assert.match(prompts,/1\/3 .*Steer left/)
    assert.match(prompts,/2\/3 .*Steer right/)
    assert.match(prompts,/3\/3 .*yellow bay/)
  }
  await drive(false)
  assert.equal(await text('rule-events'),'')
  assert.match(await text('feedback-body'),/turned the car around/)
  await click('review')
  const signal=await seek('Left indicator on',/Left indicator on/)
  const first=await seek('First stop',/D · 0 km\/h/)
  assert.equal(await text('camera'),'Switch to driver view')
  if (process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/three-point.png'})
  const check=await seek('Over the right shoulder',/Over the right shoulder/)
  assert.equal(await text('camera'),'Switch to overhead view')
  const back=await seek('Reversing completed',/R · 0 km\/h/)
  const aligned=await seek('Car facing the opposite way',/D · /)
  const finish=await seek('Stopped in the target bay',/D · 0 km\/h/)
  assert.ok(signal<first && first<check && check<back && back<aligned && aligned<finish)
  await click('primary')
  await language('sv')
  await savedReplay()
  assert.equal(await seek('Första stoppet',/D · /),first)
  assert.equal(await seek('Backningen avslutades',/R · /),back)
  assert.equal(await seek('Stopp i målrutan',/D · /),finish)
  await language('en')
  await reload()
  await drive(true)
  assert.match(await text('rule-events'),/Reverse right.*Blind spot check missed/)
  assert.match(await text('feedback-tip'),/right shoulder/)
  return {first,check,back,aligned,finish}
}
