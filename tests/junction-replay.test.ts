import {beforeAll,expect,it} from 'vitest'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {neutral,type State} from '../src/sim/intersection'
import {exampleConflict,newRecording,reconstruct} from '../src/sim/replay'
import {approachingCar,junctionPhase,junctionReplay} from '../src/view/junction-replay'

beforeAll(prepareCollisions)

function drive(wait:number, id='koivula-right', density?:'busy') {
  const record=newRecording(85,id,density)
  record.inputs=Array.from({length:960},(_,i)=>({
    ...neutral,brake:i<wait,gas:i>=wait,look:i<10 ? -1 : i>wait+250 ? 1 : 0,
  }))
  return reconstruct(unpackReplay(packReplay(record))) as State[]
}

it('locates both checks, entry, forced braking and contact in the example',()=>{
  const record=exampleConflict()
  const guide=junctionReplay(reconstruct(unpackReplay(packReplay(record))))!
  expect(guide.moments).toEqual({left:1,right:31,entry:192,braking:217,collision:239})
  expect([0,192,216,217,238,239].map(t=>junctionPhase(guide,t))).toEqual([
    'approach','entry','entry','braking','braking','collision',
  ])
  expect(junctionReplay(reconstruct({...record,version:3}))).toEqual(guide)
})

it('compares the passing car with entry without inventing a yield error',()=>{
  const frames=drive(400)
  const guide=junctionReplay(frames)!
  const {passed,entry}=guide.moments
  expect(passed).toBeLessThan(entry!)
  expect(approachingCar(frames[passed!-1])).toBeDefined()
  expect(approachingCar(frames[passed!])).toBeUndefined()
  expect(guide.moments.braking).toBeUndefined()
  expect(junctionPhase(guide,passed!)).toBe('passed')
  expect(junctionPhase(guide,entry!)).toBe('entry')
  expect(junctionPhase(guide,guide.endTick)).toBe('clear')
})

it('keeps a recorded near miss distinct from contact and a clean crossing',()=>{
  const guide=junctionReplay(drive(21))!
  expect(guide.moments.nearMiss).toBe(285)
  expect(guide.moments.collision).toBeUndefined()
  expect(junctionPhase(guide,284)).toBe('entry')
  expect(junctionPhase(guide,285)).toBe('nearMiss')
  expect(junctionPhase(guide,guide.endTick)).toBe('nearMiss')
})

it('follows the next car after the lead car passes in busy traffic',()=>{
  const frames=drive(400,'koivula-right','busy')
  const tick=junctionReplay(frames)!.moments.passed!
  const first=approachingCar(frames[tick-1])!
  const next=approachingCar(frames[tick])!
  expect(next.id).not.toBe(first.id)
  expect(next.x).toBeGreaterThan(first.x)
})

it('distinguishes a late look from a side check and leaves the empty crossing empty',()=>{
  const frames=drive(0,'koivula-empty')
  const guide=junctionReplay(frames)!
  expect(frames[252].gaze).toBe('right')
  expect(guide.moments).toEqual({left:1,entry:192})
  expect(guide.withTraffic).toBe(false)
  expect(approachingCar(frames[192])).toBeUndefined()
  expect(junctionPhase(guide,guide.endTick)).toBe('empty')
})

it('does not apply the equal-priority explanation to a yield sign or an empty buffer',()=>{
  expect(junctionReplay(drive(0,'koivula-yield'))).toBeUndefined()
  expect(junctionReplay([])).toBeUndefined()
})
