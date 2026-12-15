import {beforeAll,expect,it} from 'vitest'
import {turnRoads} from '../src/content/road-scenarios'
import {eventsFor} from '../src/learning/assessment'
import {collisionEngine,prepareCollisions,riderFootprints} from '../src/sim/collisions'
import {cycleTurn,startCycleTurn,stepCycleTurn} from '../src/sim/cycle-turn'
import {newRecording,reconstruct,type Recording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {cycleTurnGuide,riderGap} from '../src/view/cycle-turn-guide'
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
  const reading=(i:number)=>guide.describe(frames[i]).reading
  expect(reading(tick('crossing')-1)).toMatch(/To cycle crossing .*cm/)
  expect(reading(tick('crossing'))).toContain('On cycle crossing')
  expect(reading(tick('across')-1)).toContain('On cycle crossing')
  expect(reading(tick('across'))).toContain('Clear of cycle crossing')
  expect(reading(end.tick)).not.toMatch(/Gap|Waiting|Braking/)
  expect(guide.describe(end).message).toContain(scooter ? 'e-scooter rider' : 'cyclist')
  expect(cycleTurnGuide(frames.slice(0,7),'fi')!.timeline.map(m=>m.key)).toEqual(['brake','indicate','mirrorCheck'])
})

it.each([[false,26],[true,9],[false,9],[true,15],[true,0]] as const)(
  'matches rider clearance against the physics engine (scooter %s, delay %i)',(scooter,wait)=>{
    const frames=drive(scooter,wait),shapes=collisionEngine()
    let maxError=0
    for(const frame of frames) {
      const gap=riderGap(frame)
      const measured=shapes.car.contactShape({x:frame.x,y:frame.z},frame.heading,
        shapes[frame.riderKind],{x:cycleTurn.map.trackX,y:frame.cyclistZ},0,10)
      if(!measured) {
        expect(gap?.distance ?? Infinity).toBeGreaterThan(9.9999)
        continue
      }
      maxError=Math.max(maxError,Math.abs(gap!.distance-Math.max(0,measured.distance)))
      if(gap!.distance>0) {
        const [x,z,u,v]=gap!.path.slice(1).split(/ L| /).map(Number)
        expect(Math.hypot(u-x,v-z)).toBeCloseTo(gap!.distance,7)
      } else expect(gap!.path).toBe('')
    }
    expect(maxError).toBeLessThan(.005)
  })

it('distinguishes forced braking, waiting and moving again without changing the recorded event',()=>{
  const frames=drive(true,0)
  const guide=cycleTurnGuide(frames,'en')!
  const first=frames.find(f=>f.yielding)!
  expect(guide.describe(frames[first.tick-1]).reading).not.toContain('Braking')
  expect(guide.describe(first).reading).toMatch(/E-scooter rider .*Braking/)
  expect(guide.describe({...first,cyclistSpeed:0}).reading).toContain('0 km/h · Waiting')
  const resumed=frames.find(f=>f.tick>first.tick && !f.yielding)!
  expect(guide.describe(resumed).reading).not.toMatch(/Braking|Waiting/)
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
    if(key==='nearMiss') expect(detail.reading).toContain('41 cm')
    if(key==='scooterNearMiss') expect(detail.reading).toContain('29 cm')
    if(key==='contact' || key==='scooterContact') expect(detail.reading).toContain('0 cm')
    if(key==='nearMiss' || key==='scooterNearMiss') expect(guide.describe(frames[tick-1]).message).not.toEqual(detail.message)
  }
})

it('does not add a modern close pass to a historical recording',()=>{
  const frames=drive(true,9,true,7)
  expect(cycleTurnGuide(frames,'sv')!.timeline.some(m=>m.key==='scooterNearMiss')).toBe(false)
  expect(cycleTurnGuide([],'sv')).toBeUndefined()
})
