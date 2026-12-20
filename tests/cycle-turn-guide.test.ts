import {beforeAll,expect,it} from 'vitest'
import {PerspectiveCamera,Vector3} from 'three'
import {turnRoads} from '../src/content/road-scenarios'
import {eventsFor} from '../src/learning/assessment'
import {collisionEngine,prepareCollisions,riderFootprints} from '../src/sim/collisions'
import {cycleTurn,startCycleTurn,stepCycleTurn} from '../src/sim/cycle-turn'
import {newRecording,reconstruct,type Recording} from '../src/sim/replay'
import {bodyPoint,neutral,type Input} from '../src/sim/vehicle'
import {cycleTurnConflictTick,cycleTurnGuide,riderGap} from '../src/view/cycle-turn-guide'
import {turnCue,turnSteering} from '../src/view/exercises'
import {cycleTurnFraming} from '../src/view/world-views'
import {recordedTrace} from '../src/view/recorded-trace'

beforeAll(prepareCollisions)

function drive(scooter:boolean,wait:number,prepare=true,version:Recording['version']=34) {
  const variant=scooter ? cycleTurn.scenarios.scooter : cycleTurn.scenarios.standard
  const record=newRecording(85,variant.id)
  record.version=version
  let s=startCycleTurn(record.seed,variant)
  while(s.outcome==='driving') {
    const t=s.tick
    const input:Input={...neutral,gas:t>=wait,brake:t<wait,steer:turnSteering(s)}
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
  const prompt=(i:number)=>turnCue(frames[i],undefined,'en')
  const rider=scooter ? 'The e-scooter rider' : 'The cyclist'
  expect(prompt(0)).toContain('right mirror')
  expect(prompt(0)).not.toContain('Signal right')
  expect(prompt(3)).not.toContain('Signal right')
  expect(prompt(6)).not.toContain('right mirror')
  expect(prompt(6)).toContain('right shoulder')
  expect(prompt(6)).not.toContain(rider)
  expect(prompt(11)).not.toContain('right shoulder')
  expect(prompt(tick('crossing')-1)).toContain(rider+' is approaching')
  expect(prompt(tick('crossing'))).toContain(rider+' is crossing')
  expect(prompt(tick('across')-1)).toContain('Wait.')
  expect(prompt(tick('across'))).toContain(rider+' has crossed')
  expect(turnCue(frames[tick('crossing')],undefined,'en',false)).not.toContain(rider)
  expect(prompt(tick('turn'))).not.toContain(rider)
  const reading=(i:number)=>guide.describe(frames[i]).reading
  expect(reading(tick('crossing')-1)).toMatch(/To cycle crossing .*cm/)
  expect(reading(tick('crossing'))).toContain('On cycle crossing')
  expect(reading(tick('across')-1)).toContain('On cycle crossing')
  expect(reading(tick('across'))).toContain('Clear of cycle crossing')
  expect(reading(end.tick)).not.toMatch(/Gap|Waiting|Braking/)
  expect(guide.describe(end).message).toContain(scooter ? 'e-scooter rider' : 'cyclist')
  expect(cycleTurnGuide(frames.slice(0,7),'fi')!.timeline.map(m=>m.key)).toEqual(['brake','indicate','mirrorCheck'])
})

it('restores a cancelled or incorrect indicator prompt and keeps the remaining check mapped',()=>{
  const s=startCycleTurn()
  const mapped=(action:string)=>'key-'+action
  for(const signal of ['left','off'] as const) {
    const cue=turnCue({...s,shoulderChecked:true,signal},mapped,'en')
    expect(cue).not.toContain('(key-signalRight)')
    expect(cue).toContain('(key-mirror-right)')
    expect(cue).not.toContain('key-shoulder-right')
    const ready=turnCue({...s,mirrorChecked:true,shoulderChecked:true,signal},mapped,'en')
    expect(ready).toContain('(key-signalRight)')
    expect(ready).not.toContain('key-mirror-right')
  }
})

it.each([[false,330],[true,330],[true,0],[false,9]] as const)(
  'frames the turn and the rider preview without drifting (scooter %s, delay %i)',(scooter,wait)=>{
    const frames=drive(scooter,wait)
    const road=turnRoads['cycle-turn']
    const rider=frames.map(f=>({x:road.trackX,z:f.cyclistZ}))
    const clear=frames.find(f=>f.cyclistZ+riderFootprints[f.riderKind].y<road.northEdge)
    for(const [w,h] of [[320,256],[295,249],[390,405],[415,774],[910,768]]) {
      const {x,z,height}=cycleTurnFraming(frames[0],w,h,51)
      const camera=new PerspectiveCamera(51,w/h,.1,350)
      camera.up.set(0,0,-1)
      camera.position.set(x,height,z)
      camera.lookAt(x,0,z)
      camera.updateMatrixWorld()
      let margin=Infinity,drift=0
      const p=new Vector3()
      function include(x:number,y:number,z:number) {
        p.set(x,y,z).project(camera)
        margin=Math.min(margin,(p.x+1)*w/2-Math.min(w/2,240),(1-p.x)*w/2,(1-Math.abs(p.y))*h/2)
      }
      for(const frame of frames) {
        const view=cycleTurnFraming(frame,w,h,51)
        drift=Math.max(drift,Math.abs(view.x-x),Math.abs(view.z-z),Math.abs(view.height-height))
        for(const lateral of [-1.08,1.08]) for(const along of [-2.32,2.32]) {
          const point=bodyPoint(frame,lateral,along)
          include(point.x,1.8,point.z)
        }
        if(clear && frame.tick>clear.tick) continue
        include(road.trackX,1.8,frame.cyclistZ+1.15)
        const tip=recordedTrace(rider,frame.tick,1.4).future.at(-1)
        if(tip) include(tip.x,0,tip.z)
      }
      expect(margin).toBeGreaterThan(0)
      expect(drift).toBe(0)
    }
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
  expect(cycleTurnConflictTick(frames.at(-1)!)).toBeUndefined()
  expect(guide.describe(frames[turn-1]).reading).not.toContain('Not checked')
  expect(guide.describe(frames[turn]).reading).toContain('Right side mirror · Not checked yet\nOver the right shoulder · Not checked yet')
  expect(guide.describe(frames[turn+1]).reading).toContain('Right side mirror · Not checked yet\nOver the right shoulder · 0.02 s after')
})

it.each([false,true])('finds the rider conflict after earlier checks and respects retry boundaries (scooter %s)',scooter=>{
  const frames=drive(scooter,scooter ? 15 : 9,false)
  const end=frames.at(-1)!
  const collision=end.events.find(e=>e.rule===(scooter ? 'scooterContact' : 'contact'))!
  expect(end.events[0].rule).toBe('mirror')
  expect(end.eventTick).toBeLessThan(collision.tick)
  // The cyclist has already been forced to brake before contact.
  if(!scooter) expect(end.events).toContainEqual({tick:193,rule:'yield'})
  expect(cycleTurnConflictTick(end)).toBe(scooter ? collision.tick : 193)
  if(!scooter) expect(cycleTurnConflictTick(end,193)).toBe(collision.tick)
  expect(cycleTurnConflictTick(end,collision.tick-1)).toBe(collision.tick)
  expect(cycleTurnConflictTick(end,collision.tick)).toBeUndefined()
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
    expect(detail.message).toContain(feedback.title)
    expect(cycleTurnConflictTick(frames.at(-1)!,tick-1)).toBe(tick)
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
  expect(cycleTurnConflictTick(frames.at(-1)!)).not.toBe(222)
  expect(cycleTurnGuide(frames,'sv')!.timeline.some(m=>m.key==='scooterNearMiss')).toBe(false)
  expect(cycleTurnGuide([],'sv')).toBeUndefined()
})
