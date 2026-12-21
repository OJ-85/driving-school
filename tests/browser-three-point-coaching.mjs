import assert from 'node:assert/strict'
import {driveManoeuvre} from './manoeuvre-driver.mjs'

export default async function threePointCoaching(page,base) {
  const {by,click,text,reload,seek,savedReplay,start,actions}=await driveManoeuvre(page,base,'course-three-point-turn',{
    gas:'M',brake:'P',drive:'N',reverse:'V',steerLeft:'J',steerRight:'L',signalLeft:'U',
    'mirror-left':'B','mirror-right':'H','shoulder-left':'C','shoulder-right':'F',
  })
  for(const [i,steps] of [
    ['mirror (B)','shoulder (C)','Signal left (U)','select D (N)','Steer left (J)'],
    ['mirror (H)','shoulder (F)','select R (V)','Steer right (L)'],
    ['mirror (B)','shoulder (C)','select D (N)','Steer left (J)'],
  ].entries()){
    const cues=actions.filter(x=>x.startsWith((i+1)+'/3')).join(' ')
    let prior=-1
    for(const step of [...steps,'accelerator gently (M)','Release the accelerator','Stop now (P)']){
      const index=cues.indexOf(step,prior+1)
      assert.ok(index>prior,step+' missing or out of order in '+cues)
      prior=index
    }
  }
  assert.equal(await text('rule-events'),'')
  assert.match(await text('feedback-body'),/turned the car around/)
  await savedReplay()
  const first=await seek('First stop',/D · 0 km\/h/)
  const shoulder=await seek('Over the right shoulder',/Over the right shoulder/)
  const back=await seek('Reversing completed',/R · 0 km\/h/)
  const finish=await seek('Stopped in the target bay',/D · 0 km\/h/)
  assert.ok(first<shoulder && shoulder<back && back<finish)
  await reload()
  for(const level of ['serious','off']){
    await start(level)
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    assert.match(await text('description'),/left side mirror \(B\)/)
    await click('primary')
    await click('leave')
  }
  return {first,shoulder,back,finish,delayMs:400}
}
