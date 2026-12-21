import assert from 'node:assert/strict'
import {driveManoeuvre} from './manoeuvre-driver.mjs'

export default async function reverseCornerCoaching(page,base) {
  const {by,click,text,reload,seek,savedReplay,start,actions}=await driveManoeuvre(page,base,'course-reverse-corner',{
    gas:'M',brake:'P',drive:'N',reverse:'V',park:'S',steerLeft:'J',steerRight:'L',
    'mirror-center':'B','shoulder-right':'F',
  })
  let prior=-1
  for (const step of ['rear-view mirror (B)','right shoulder (F)','select R (V)','accelerator gently (M)',
    'Release the accelerator','Steer right (L)','Release the steering control','Brake now (P)','select P (S)']){
    const index=actions.findIndex((cue,i)=>i>prior && cue.includes(step))
    assert.ok(index>prior,step+' missing or out of order in '+actions)
    prior=index
  }
  assert.equal(await text('rule-events'),'')
  assert.match(await text('feedback-body'),/reversed around the corner/)
  await savedReplay()
  const check=await seek('Over the right shoulder',/Over the right shoulder/)
  const entry=await seek('Passed gate 1',/R · /)
  const turn=await seek('Halfway through the turn',/45°/)
  const exit=await seek('Passed gate 2',/R · /)
  const bay=await seek('Whole car inside the blue bay',/R · /)
  const braking=await seek('Braking started',/R · /)
  const stopped=await seek('Car stopped',/R · 0 km\/h/)
  const park=await seek('P selected',/P · 0 km\/h/)
  assert.ok(check<entry && entry<turn && turn<exit && exit<bay && bay<braking && braking<stopped && stopped<park)
  await reload()
  for(const level of ['serious','off']){
    await start(level)
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    assert.match(await text('description'),/in a mirror/)
    await click('primary')
    await click('leave')
  }
  return {check,entry,turn,exit,bay,braking,stopped,park,delayMs:400}
}
