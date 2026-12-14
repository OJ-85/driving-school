import {beforeAll,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {discInputMinute,parking,parkingCrosswalkPosition,parkingJunctionPosition,parkingPosition,parkingSignAt,type ParkingState} from '../src/sim/parking'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {parkingFeedback,parkingMoment,parkingReplay} from '../src/view/parking-review'
import {parkingGuide} from '../src/view/parking-guide'
import {curbGuide} from '../src/view/curb-guide'
import {aboveFocus} from '../src/view/world-views'
import {driveParking,parkingPair,parkInStages,type ParkingDriver} from './parking-driver'

beforeAll(prepareCollisions)

it('reads native and plain text disc times without recording NaN',()=>{
  for(const [input,minute] of [['', 'none'],['00:00',0],['9.05',545],['10:30',630],['10:30:00.000',630],['23:59',1439]] as const)
    expect(discInputMinute(input)).toBe(minute)
  for(const invalid of ['24:00','12:60','10:15:12','10:3','NaN','-1:00','00:30x'])
    expect(discInputMinute(invalid)).toBeUndefined()
})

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
  const drop=curbGuide(clean,'en')
  expect(drop.describe(clean).message).toContain('passenger')
  expect(drop.lines(end).zone).toContain(' V'+parking.map.shopFront.noParkingZ+' ')
  expect(drop.lines(clean).zone).toContain(' V'+parking.map.shopFront.parkingPlaceZ+' ')
  expect(parkingGuide(shopping.faultFrames,'en')!.describe(shopping.end).label).toContain('C38')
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
    const ruler=curbGuide(end,'en').lines(end).gap
    const [,corner,edge]=ruler.split(' ')
    expect(Math.abs(Number(corner)-Number(edge.slice(1)))).toBeCloseTo(fault.distance,8)
    expect(at.gear).toBe('P')
  })

it('identifies an overlap with the junction separately from a short gap',()=>{
  const {end}=parkingPair('junction','junctionArea',pullOver(500),pullOver(340))
  expect(parkingJunctionPosition(end)).toMatchObject({side:'in',distance:0})
  expect(parkingPosition(end).inside).toBe(true)
  expect(curbGuide(end,'sv').lines(end).gap).toBe('')
})

it('keeps a sub-five-metre crossing gap below five in feedback and replay in all languages',()=>{
  const {clean,end,faultFrames}=parkingPair('crosswalk','crosswalkGap',pullOver(388,145,96),pullOver(389,145,96))
  expect(parkingCrosswalkPosition(clean)!.distance).toBeGreaterThanOrEqual(5)
  const {distance}=parkingCrosswalkPosition(end)!
  const focus=aboveFocus.parking
  if(typeof focus!=='function') throw Error('Expected parking camera')
  const crossing=parking.scenarios.crosswalk.crosswalk
  expect(focus(end).z).toBeCloseTo((end.z+crossing.z+crossing.depth/2)/2)
  expect(distance).toBeGreaterThan(4.99)
  expect(distance).toBeLessThan(5)
  for(const language of ['fi','sv','en'] as const) {
    const metres=language==='en' ? '4.99 m' : '4,99 m'
    expect(parkingMoment(end,language)).toContain(metres)
    expect(parkingGuide(faultFrames,language)!.describe(end).reading).toContain(metres)
    const {gap,limit}=curbGuide(end,language).lines(end)
    const firstStripe=parking.scenarios.crosswalk.crosswalk
    const edge=firstStripe.z+firstStripe.depth/2
    expect(gap.endsWith(' V'+edge)).toBe(true)
    expect(limit).toContain(' '+(edge+firstStripe.clearance)+' ')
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
const facingBackwards=parkInStages([
  {gas:230,steer:0},
  {gas:138,steer:-1,signal:'right'},
  {gas:218,steer:1,gear:'R',check:'mirror-center'},
  {gas:230,steer:0,gear:'R',check:'mirror-center'},
])

it('grades a car facing the wrong way entirely inside the permitted curb strip',()=>{
  const {end}=parkingPair('junction','curbAlignment',pullOver(500),facingBackwards)
  expect(parkingPosition(end)).toEqual({inside:true,aligned:false})
  expect(curbGuide(end,'en').describe(end).reading).toContain('Check the direction')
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
    const guide=parkingGuide(faultFrames,'en')!
    const stop=arrival!.tick
    expect(guide.describe(faultFrames[stop-1]).reading).not.toContain('10:17')
    expect(guide.describe(faultFrames[stop]).reading).toContain('Arrival 10:17')
    expect(guide.describe(before).message).toContain('11:00')
    expect(guide.describe(at).reading).toContain(labels.get(at.tick))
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

it('keeps the car in frame on the approach and in the side street',()=>{
  const {state}=driveParking('junction',pullOver(500))
  const focus=aboveFocus.parking
  if(typeof focus!=='function') throw Error('Expected parking camera')
  for(const point of [{x:1.9,z:25},{x:-42,z:0},{x:2.6,z:-20}]) {
    const camera=focus({...state,...point})
    expect(Math.abs(camera.x-point.x)).toBeLessThanOrEqual(6)
    expect(Math.abs(camera.z-point.z)).toBeLessThanOrEqual(6)
  }
})
