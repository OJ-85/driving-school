import {beforeAll,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {parking,parkingCrosswalkPosition,parkingJunctionPosition,parkingPosition,parkingSignAt,type ParkingState} from '../src/sim/parking'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {parkingFeedback,parkingMoment,parkingReplay} from '../src/view/parking-review'
import {driveParking,parkingPair,type ParkingDriver} from './parking-driver'

beforeAll(prepareCollisions)

function pullOver(stop:number,gasUntil=185,straighten=98,shown:Input['parkingDisc']=630):ParkingDriver {
  return s=>{
    const t=s.tick
    const input:Input={...neutral,gas:t>=8 && t<gasUntil,brake:t>=stop,
      steer:t>=60 && t<72 ? 1 : t>=92 && t<straighten ? -1 : 0}
    if(t===0) input.signal='right'
    if(t>=stop && s.speed===0) input.selectGear='P'
    if(s.disc?.arrival!==undefined) input.parkingDisc=shown
    return input
  }
}

function rearZ(s:ParkingState) {
  return s.z+2.2*Math.abs(Math.cos(s.heading))+0.9*Math.abs(Math.sin(s.heading))
}

it.each(['passenger','shopping','disc'] as const)('records C37 on stopping, before P is selected in %s',task=>{
  const {before,at,end,faultFrames}=parkingPair(task,'noStopping',pullOver(420),pullOver(294))
  expect(before.speed).toBeGreaterThan(0)
  expect(at).toMatchObject({gear:'D',speed:0,outcome:'driving'})
  expect(parkingSignAt(at)).toBe('C37')
  expect(end).toMatchObject({gear:'P',outcome:'off-route'})
  expect(parkingReplay(faultFrames,[],'en').labels.get(at.tick)).toContain('Car stopped')
})

it('allows a drop-off as soon as the rear clears C37 but disallows shopping at the same spot',()=>{
  const {clean,end}=parkingPair('passenger','noStopping',pullOver(295),pullOver(294))
  const shopping=parkingPair('shopping','noParking',pullOver(388),pullOver(295))
  expect(parkingSignAt(end)).toBe('C37')
  expect(parkingSignAt(clean)).toBe('C38')
  expect(rearZ(end)).toBeGreaterThan(parking.map.shopFront.noParkingZ)
  expect(rearZ(clean)).toBeLessThanOrEqual(parking.map.shopFront.noParkingZ)
  expect(shopping.end).toMatchObject({x:clean.x,z:clean.z,heading:clean.heading,gear:'P'})
  expect(shopping.before.events).toEqual([])
})

it.each(['shopping','disc'] as const)('requires the full car beyond C38 before parking for %s',task=>{
  const {clean,at,end,before}=parkingPair(task,'noParking',pullOver(388),pullOver(387))
  expect(parkingSignAt(clean)).toBe('E2')
  expect(parkingSignAt(end)).toBe('C38')
  expect(rearZ(end)).toBeGreaterThan(parking.map.shopFront.parkingPlaceZ)
  expect(rearZ(clean)).toBeLessThanOrEqual(parking.map.shopFront.parkingPlaceZ)
  expect(before).toMatchObject({gear:'D',speed:0})
  expect(at.gear).toBe('P')
  expect(at.disc?.arrival).toBeUndefined()
})

it.each([[228,229,96,'before'],[489,488,98,'after']] as const)(
  'checks the five-metre boundary at consecutive brake ticks %i and %i (steering to %i, %s the junction)',
  (allowed,short,straighten,side)=>{
    const {clean,end,at}=parkingPair('junction','junctionGap',pullOver(allowed,185,straighten),pullOver(short,185,straighten))
    const safe=parkingJunctionPosition(clean)!,fault=parkingJunctionPosition(end)!
    expect(safe.side).toBe(side)
    expect(safe.distance).toBeGreaterThanOrEqual(5)
    expect(fault.side).toBe(side)
    expect(fault.distance).toBeLessThan(5)
    expect(at.gear).toBe('P')
  })

it('identifies an overlap with the junction separately from a short gap',()=>{
  const {end}=parkingPair('junction','junctionArea',pullOver(500),pullOver(340))
  expect(parkingJunctionPosition(end)).toMatchObject({side:'in',distance:0})
  expect(parkingPosition(end).inside).toBe(true)
})

it('keeps a sub-five-metre crossing gap below five in feedback and replay in all languages',()=>{
  const {clean,end,faultFrames}=parkingPair('crosswalk','crosswalkGap',pullOver(388,145,96),pullOver(389,145,96))
  expect(parkingCrosswalkPosition(clean)!.distance).toBeGreaterThanOrEqual(5)
  const {distance}=parkingCrosswalkPosition(end)!
  expect(distance).toBeGreaterThan(4.99)
  expect(distance).toBeLessThan(5)
  for(const language of ['fi','sv','en'] as const) {
    const metres=language==='en' ? '4.99 m' : '4,99 m'
    expect(parkingMoment(end,language)).toContain(metres)
    expect(parkingFeedback(end,language).body).toContain(metres)
    expect(parkingReplay(faultFrames,[],language).labels.get(end.tick)).toContain(metres)
  }
})

it('separates stopping on the crossing from parking beyond the requested frontage',()=>{
  const on=parkingPair('crosswalk','onCrosswalk',pullOver(300),pullOver(400))
  const beyond=parkingPair('crosswalk','curbPosition',pullOver(300),pullOver(466))
  expect(parkingCrosswalkPosition(on.end)!.side).toBe('on')
  expect(parkingCrosswalkPosition(beyond.end)).toMatchObject({side:'after',tooClose:false})
  expect(beyond.at.gear).toBe('P')
})

// The curb strip is too narrow for a car at a 12-degree angle. Turn
// around at the junction and reverse along the curb to isolate direction.
const facingBackwards:ParkingDriver=s=>{
  const legs=[
    {gas:230,steer:0,reverse:false},
    {gas:138,steer:-1,reverse:false},
    {gas:218,steer:1,reverse:true},
    {gas:230,steer:0,reverse:true},
  ] as const
  let t=s.tick
  for(const leg of legs) {
    // Hold each steering angle at rest, accelerate, then brake to a stop.
    if(t<leg.gas+90) {
      const input:Input={...neutral,analog:true,gas:t>=20 && t<20+leg.gas,brake:t<20 || t>=20+leg.gas,steer:leg.steer}
      if(leg.steer===-1 && t===0) input.signal='right'
      if(leg.reverse && t===0) {input.check='mirror-center';input.selectGear='R'}
      return input
    }
    t-=leg.gas+90
  }
  return {...neutral,brake:true,selectGear:'P'}
}

it('grades a car facing the wrong way entirely inside the permitted curb strip',()=>{
  const {end}=parkingPair('junction','curbAlignment',pullOver(500),facingBackwards)
  expect(parkingPosition(end)).toEqual({inside:true,aligned:false})
  expect(parkingJunctionPosition(end)).toMatchObject({side:'after',tooClose:false})
  expect(Math.cos(end.heading)).toBeLessThan(-0.99)
})

it.each([[617,'none','discMissing'],[630,600,'discTime'],[617,660,'discTime']] as const)(
  'accepts %s and rejects %s at the 10:17 arrival (%s)',(allowed,shown,key)=>{
    const {at,before,faultFrames,cleanFrames}=parkingPair('disc',key,pullOver(420,185,98,allowed),pullOver(420,185,98,shown))
    expect(cleanFrames[at.tick-1]).toEqual(before)
    expect(before).toMatchObject({gear:'P',disc:{arrival:617},outcome:'driving'})
    expect(at.disc!.shown).toBe(shown)
    const {arrival,labels}=parkingReplay(faultFrames,[],'en')
    expect(arrival).toEqual({tick:at.disc!.stoppedAtTick,minute:617})
    expect(labels.get(arrival!.tick)).toContain('10:17')
    expect(labels.get(at.tick)).toBe(parkingMoment(at,'en').split(' · ').at(-1))
  })

it('uses the stop time even when selecting P or setting the disc crosses a minute boundary',()=>{
  const pull=pullOver(420,185,98,617)
  const stopped=driveParking('disc',pull).state.disc!.stoppedAtTick
  function stopAt(tick:number):ParkingDriver {
    const delay=tick-stopped
    return s=>s.tick<delay ? neutral : pull({...s,tick:s.tick-delay})
  }
  const minute=60*HZ
  const {clean,end}=parkingPair('disc','discTime',stopAt(minute-1),stopAt(minute))
  expect(clean.tick).toBeGreaterThan(minute)
  expect(clean.disc).toMatchObject({stoppedAtTick:minute-1,arrival:617,shown:617})
  expect(end.disc).toMatchObject({stoppedAtTick:minute,arrival:618,shown:617})
})
