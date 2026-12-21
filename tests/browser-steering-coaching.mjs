import assert from 'node:assert/strict'
import {driveManoeuvre} from './manoeuvre-driver.mjs'

export default async function steeringCoaching(page,base) {
  const keys={gas:'M',brake:'P',drive:'N',steerLeft:'J',steerRight:'L'}
  const {by,text,click,actions,savedReplay,seek,reload,start}=await driveManoeuvre(page,base,'course-steering',keys)
  assert.match(actions[0],/\(P\).*select D \(N\)/)
  assert.match(actions[1],/Steer left \(J\).*accelerator gently \(M\)/)
  let prior=1
  for(const step of ['Release the accelerator','Steer right (L)','Steer left (J)','Release the steering control','Brake now (P)']){
    const index=actions.findIndex((cue,i)=>i>prior && cue.includes(step))
    assert.ok(index>prior,step+' missing or out of order in '+actions)
    prior=index
  }
  assert.equal(await text('rule-events'),'')
  assert.equal(await text('feedback-title'),'Objective achieved')
  await savedReplay()
  const first=await seek('Passed gate 1',/D · /)
  const second=await seek('Passed gate 2',/D · /)
  const braking=await seek('Braking started',/D · /)
  const target=await seek('Stopped in the target bay',/D · 0 km\/h/)
  assert.ok(first<second && second<braking && braking<target)
  await reload()
  for(const level of ['serious','off']){
    await start(level)
    assert.equal(await by('road-caption').locator('.drive-action').textContent(),'')
    assert.match(await text('description'),/select D \(N\)/)
    await click('primary')
    await click('leave')
  }
  return {first,second,braking,target,delayMs:400}
}
