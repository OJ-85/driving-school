import {beforeAll,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {parking,parkingPosition} from '../src/sim/parking'
import {bodyPoint,HZ,neutral,type Input} from '../src/sim/vehicle'
import {parkingReplay} from '../src/view/parking-review'
import {parkingGuide} from '../src/view/parking-guide'
import {parkingRoads} from '../src/content/road-scenarios'
import {bayDriver,driveParking,parkingPair,parkInStages,type ParkingDriver} from './parking-driver'

beforeAll(prepareCollisions)

const bays=['square','angled','parallel'] as const

// Reverse straight past the space, then enter it nose first in two forward arcs.
const noseFirst=(back:number)=>parkInStages([
  {gas:back,steer:0,gear:'R',check:'mirror-center'},
  {gas:108,steer:1,gear:'D',signal:'right'},
  {gas:108,steer:-1},
])

for(const bay of bays) {
  it('requires the indicator before the first turn into the '+bay+' space',()=>{
    const guide=bayDriver(bay,{signal:false})
    const turn=driveParking(bay,guide).state.eventTick!
    function signalAt(tick:number):ParkingDriver {
      return s=>{
        const input=guide(s)
        if(s.tick+1===tick) input.signal='right'
        return input
      }
    }
    const {at,before,end,cleanFrames,faultFrames}=parkingPair(bay,'signal',signalAt(turn-1),signalAt(turn))
    const guideClean=parkingGuide(cleanFrames,'en')!
    expect(guideClean.checks).toContainEqual(expect.objectContaining({key:'signal',tick:turn-1,view:'driver'}))
    expect(parkingGuide(faultFrames,'en')!.checks).toContainEqual(expect.objectContaining({key:'signal',missing:'Missing'}))
    const closest=guideClean.timeline.find(m=>m.key==='closest')!
    expect(closest.tick).toBeGreaterThan(0)
    expect(guideClean.describe(cleanFrames[closest.tick]).reading).toContain(closest.label.split(' · ')[1])
    expect(before).toMatchObject({beganTurn:false,signal:'off'})
    expect(at).toMatchObject({beganTurn:true,signal:'right',tick:turn})
    expect(cleanFrames[turn-1].signal).toBe('right')
    expect(end.outcome).toBe('finished')
    expect(parkingPosition(end)).toEqual({inside:true,aligned:true})
  })

  it('detects driving past the '+bay+' exercise area without parking',()=>{
    const {at,before,end}=parkingPair(bay,'route',bayDriver(bay),()=>({...neutral,gas:true}))
    const limit=parking.map.bayNearZ-8
    expect(before.z).toBeGreaterThanOrEqual(limit)
    expect(at.z).toBeLessThan(limit)
    expect(at).toEqual(end)
    expect(at.outcome).toBe('off-route')
  })

  it('distinguishes a parked car from the kerb beside the '+bay+' space',()=>{
    const intoCar=bay==='parallel' ? noseFirst(390) : bayDriver(bay,{startTurn:30})
    const intoKerb=bayDriver(bay,bay==='parallel' ? {straighten:250} : {stop:490})
    for(const [key,driver] of [['contact',intoCar],['kerb',intoKerb]] as const) {
      const {at,before,end,faultFrames}=parkingPair(bay,key,bayDriver(bay),driver)
      expect(before.outcome).toBe('driving')
      expect(at).toEqual(end)
      expect(at.outcome).toBe('collision')
      expect(parkingGuide(faultFrames,'fi')!.timeline.some(m=>m.key==='closest')).toBe(false)
      const road=parkingRoads.get(at.scenarioId)!
      const rightmost=Math.max(bodyPoint(at,0.9,2.2).x,bodyPoint(at,0.9,-2.2).x)
      if(key==='kerb') expect(rightmost).toBeGreaterThanOrEqual(road.outerEdge)
      else expect(rightmost).toBeLessThan(road.outerEdge)
    }
  })
}

it.each([['square',391],['angled',419],['parallel',376]] as const)(
  'checks the entire car when braking one tick early in the %s bay',(bay,stop)=>{
    const {clean,at,before,end,cleanFrames,faultFrames}=parkingPair(bay,'position',bayDriver(bay,{stop}),bayDriver(bay,{stop:stop-1}))
    expect(parkingGuide(cleanFrames,'en')!.describe(clean).reading).toContain('Margin to edge')
    expect(parkingGuide(faultFrames,'en')!.describe(at).reading).toContain('Outside bay')
    expect(parkingPosition(clean).inside).toBe(true)
    expect(parkingPosition(at).inside).toBe(false)
    expect(Math.abs(before.speed)).toBe(0)
    expect(before.gear).not.toBe('P')
    expect(at.gear).toBe('P')
    expect(at).toEqual(end)
    expect(end.outcome).toBe('off-route')
  })

it('grades the heading separately from position after a reverse entry',()=>{
  const {clean,end}=parkingPair('parallel','alignment',bayDriver('parallel',{stop:430}),bayDriver('parallel',{stop:431}))
  expect(clean.reversedIntoSpace).toBe(true)
  expect(end.reversedIntoSpace).toBe(true)
  expect(parkingPosition(end)).toEqual({inside:true,aligned:false})
  expect(Math.abs(clean.heading)*180/Math.PI).toBeLessThanOrEqual(12)
  expect(Math.abs(end.heading)*180/Math.PI).toBeGreaterThan(12)
})

it('checks the direction of travel when the rear axle enters the space',()=>{
  const {cleanFrames,faultFrames,end}=parkingPair('parallel','reverse',bayDriver('parallel'),noseFirst(360))
  const space=parking.scenarios.parallel.space
  const mouth=space.x-space.width/2
  for(const [frames,backwards] of [[cleanFrames,true],[faultFrames,false]] as const) {
    const entry=frames.findIndex(s=>bodyPoint(s,0,1.35).x>=mouth)
    const reverse=frames.findIndex(s=>s.speed<0)
    expect(reverse).toBeGreaterThan(0)
    expect(entry).toBeGreaterThan(reverse)
    expect(frames[entry].speed<0).toBe(backwards)
    expect(frames[entry].reversedIntoSpace).toBe(backwards)
    const {labels}=parkingReplay(frames,[],'en')
    expect(labels.get(reverse)).toContain('Reversing started')
    if(backwards) expect(labels.get(entry)).toContain('Rear axle crossed into the space')
    else expect([...labels.values()].join(' ')).not.toContain('Rear axle crossed into the space')
  }
  expect(parkingPosition(end)).toEqual({inside:true,aligned:true})
  expect(end.outcome).toBe('off-route')
})

it.each(['mirror-center','shoulder-left','shoulder-right'] as const)(
  'accepts a %s check five seconds before reversing and expires it one tick later',check=>{
    const guide=bayDriver('parallel',{check:false})
    const delay=5*HZ
    const moving=driveParking('parallel',guide).state.eventTick!+delay
    function checked(age:number):ParkingDriver {
      return s=>{
        const input:Input=s.tick<delay ? {...neutral} : guide({...s,tick:s.tick-delay})
        if(s.tick+1===moving-age) input.check=check
        return input
      }
    }
    const {at,before,end,cleanFrames,faultFrames}=parkingPair('parallel','rear',checked(delay),checked(delay+1))
    const rear=parkingGuide(faultFrames,'en')!.checks.find(m=>m.key==='rear-'+moving)!
    expect(rear).toMatchObject({view:'driver',tick:moving-delay-1})
    expect(rear.label).toContain('Too early')
    expect(parkingGuide(cleanFrames,'en')!.checks.find(m=>m.key===rear.key)!.label).not.toContain('Too early')
    expect(Math.abs(before.speed)).toBe(0)
    expect(at.speed).toBeLessThan(0)
    expect(at.tick).toBe(moving)
    expect(at.rearCheckTick).toBe(moving-delay-1)
    expect(cleanFrames[moving].rearCheckTick).toBe(moving-delay)
    expect(end.outcome).toBe('finished')
  })
