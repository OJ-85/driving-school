import {beforeAll,expect,it} from 'vitest'
import {turnRoads} from '../src/content/road-scenarios'
import {eventsFor} from '../src/learning/assessment'
import {prepareCollisions,riderFootprints} from '../src/sim/collisions'
import {cycleTurn,startCycleTurn,stepCycleTurn} from '../src/sim/cycle-turn'
import {newRecording,reconstruct,type Recording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {cycleTurnGuide} from '../src/view/cycle-turn-guide'
import {turnCue} from '../src/view/exercises'

beforeAll(prepareCollisions)

function drive(scooter:boolean,wait:number,prepare=true,version:Recording['version']=34) {
  const variant=scooter ? cycleTurn.scenarios.scooter : cycleTurn.scenarios.standard
  const record=newRecording(85,variant.id)
  record.version=version
  let s=startCycleTurn(record.seed,variant)
  while(s.outcome==='driving') {
    const cue=turnCue(s),t=s.tick
    const input:Input={...neutral,gas:t>=wait,brake:t<wait,
      steer:cue.startsWith('Ohjaa oikealle') ? 1 : cue.startsWith('Ohjaa vasemmalle') ? -1 : 0}
    if(prepare) {
      if(t===2) input.signal='right'
      if(t===5) input.check='mirror-right'
      if(t===10) input.check='shoulder-right'
    } else if(s.turning && !record.inputs.some(i=>i.check==='shoulder-right')) {
      input.check='shoulder-right'
    }
    record.inputs.push(input)
    s=stepCycleTurn(s,input,version)
  }
  return reconstruct(record).map(frame=>{
    if(frame.world!=='cycle-turn') throw Error('Wrong recording')
    return frame
  })
}

it.each([false,true])('shows checks and crossing edges on a clean turn (scooter %s)',scooter=>{
  const frames=drive(scooter,330)
  const end=frames.at(-1)!
  expect(end.outcome).toBe('finished')
  expect(end.events).toEqual([])
  const guide=cycleTurnGuide(frames,'en')!
  const tick=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
  expect(tick('mirrorCheck')).toBe(6)
  expect(tick('shoulderCheck')).toBe(11)
  expect(tick('indicate')).toBe(3)
  expect(tick('brake')).toBe(1)
  expect(guide.describe(frames[6]).message).toContain('right mirror')
  expect(guide.describe(frames[11]).message).toContain('right shoulder')
  expect(guide.observations.map(m=>m.key)).toEqual(['crossing','across','turn'])
  const {southEdge,northEdge}=turnRoads['cycle-turn']
  const half=riderFootprints[end.riderKind].y
  expect(tick('crossing')).toBe(frames.findIndex(f=>f.cyclistZ-half<=southEdge))
  expect(tick('across')).toBe(frames.findIndex(f=>f.cyclistZ+half<northEdge))
  expect(tick('turn')).toBe(frames.findIndex(f=>f.turning))
  expect(guide.describe(end).message).toContain(scooter ? 'e-scooter rider' : 'cyclist')
  expect(cycleTurnGuide(frames.slice(0,7),'fi')!.timeline.map(m=>m.key)).toEqual(['brake','indicate','mirrorCheck'])
})

it('preserves simultaneous faults and distinguishes the first late glance',()=>{
  const frames=drive(false,330,false)
  const guide=cycleTurnGuide(frames,'en')!
  const turn=frames.findIndex(f=>f.turning)
  expect(guide.timeline.filter(m=>m.tick===turn).map(m=>m.key)).toEqual(['turn','mirror','shoulder','signal'])
  expect(guide.timeline.some(m=>m.key==='shoulderCheck')).toBe(false)
  expect(guide.timeline).toContainEqual(expect.objectContaining({key:'lateShoulder',tick:turn+1}))
  expect(guide.describe(frames[turn+1]).message).toContain('already started')
  expect(guide.describe(frames[turn]).message).toMatch(/mirror.*shoulder.*signal/i)
})

it.each([
  [false,26,'nearMiss',255],[true,9,'scooterNearMiss',222],
  [false,9,'contact',221],[true,15,'scooterContact',215],
  [true,0,'scooterYield',161],
] as const)('seeks to recorded %s/%i %s at %i in all languages',(scooter,wait,key,tick)=>{
  const frames=drive(scooter,wait)
  for(const language of ['fi','sv','en'] as const) {
    const guide=cycleTurnGuide(frames,language)!
    const event=guide.timeline.find(m=>m.key===key)!
    expect(event.tick).toBe(tick)
    const detail=guide.describe(frames[tick])
    const feedback=eventsFor(frames.at(-1)!,language).find(e=>e.tick===tick)!
    expect(detail.message).toContain(feedback.tip)
    expect(event.label).toBe(feedback.title)
    if(key==='nearMiss' || key==='scooterNearMiss') expect(guide.describe(frames[tick-1]).message).not.toEqual(detail.message)
  }
})

it('does not add a modern close pass to a historical recording',()=>{
  const frames=drive(true,9,true,7)
  expect(cycleTurnGuide(frames,'sv')!.timeline.some(m=>m.key==='scooterNearMiss')).toBe(false)
  expect(cycleTurnGuide([],'sv')).toBeUndefined()
})
