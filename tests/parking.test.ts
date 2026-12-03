import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { parking, parkingCrosswalkPosition, parkingJunctionPosition, parkingPosition, parkingSignAt, startParking, stepParking } from '../src/sim/parking'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { assess } from '../src/learning/assessment'
import { readParkingRoads } from '../src/content/parking-road'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'

beforeAll(prepareCollisions)

it.each([[617,undefined],[630,undefined],[600,'discTime'],[660,'discTime'],['none','discMissing']] as const)(
  'drives into the signed space, sets the disc to %s and replays the decision',async (shown,rule) => {
    const variant = parking.scenarios.disc
    let state = startParking(variant)
    const recording = newRecording(85,variant.id)
    while (state.outcome === 'driving') {
      const t = state.tick
      const input:Input = {...neutral,gas:t >= 8 && t < 185,steer:t >= 60 && t < 72 ? 1 : t >= 92 && t < 98 ? -1 : 0,
        brake:t >= 420}
      if (t === 0) { input.signal = 'right'; input.parkingDisc = 660 }
      if (t >= 420 && !state.speed) input.selectGear = 'P'
      if (state.disc?.arrival !== undefined) input.parkingDisc = shown
      recording.inputs.push(input)
      state = stepParking(state,input)
    }
    expect(state).toMatchObject({outcome:rule ? 'off-route' : 'finished',gear:'P',disc:{arrival:617,shown}})
    expect(state.events.map(event => event.rule)).toEqual(rule ? [rule] : [])
    expect((await playRecording(packReplay(recording))).state).toEqual(state)
    const frames = reconstruct(recording)
    expect(frames.at(-1)).toEqual(state)
    expect(frames.at(-2)).toMatchObject({outcome:'driving',disc:{arrival:617}})
    expect(frames.at(-2)).not.toHaveProperty('disc.shown')
  })

it('keeps the parking arrival time while waiting to select P or set the disc',() => {
  const start = {...startParking(parking.scenarios.disc),tick:3598,x:2.55,z:-10,beganTurn:true,speed:0.001}
  const stopped = stepParking(start,{...neutral,brake:true})
  const parked = stepParking({...stopped,tick:3601},{...neutral,brake:true,selectGear:'P'})
  expect(parked.disc).toMatchObject({stoppedAtTick:3599,arrival:617})
  const waiting = stepParking(parked,{...neutral,gas:true,selectGear:'D'})
  expect(waiting).toMatchObject({speed:0,gear:'P',disc:parked.disc,outcome:'driving'})
  const prohibited = stepParking({...stopped,z:0},{...neutral,brake:true,selectGear:'P',parkingDisc:630})
  expect(prohibited).toMatchObject({outcome:'off-route',events:[{rule:'noParking'}]})
  expect(prohibited.disc?.arrival).toBeUndefined()
})

it.each([
  [215,'before',undefined], [250,'before','junctionGap'], [340,'in','junctionArea'],
  [430,'after','junctionGap'], [500,'after',undefined],
] as const)('drives to a T-junction parking choice at tick %i and reproduces its clearance',async (stop,side,rule) => {
  const variant = parking.scenarios.junction
  let state = startParking(variant)
  const recording = newRecording(85,variant.id)
  while (state.outcome === 'driving') {
    const t = state.tick
    const input:Input = {...neutral,gas:t >= 8 && t < 185,
      steer:t >= 60 && t < 72 ? 1 : t >= 92 && t < (stop === 215 ? 96 : 98) ? -1 : 0,brake:t >= stop}
    if (t === 0) input.signal = 'right'
    if (t >= stop && !state.speed) input.selectGear = 'P'
    recording.inputs.push(input)
    state = stepParking(state,input)
  }
  expect(state).toMatchObject({outcome:rule ? 'off-route' : 'finished',gear:'P'})
  expect(parkingJunctionPosition(state)).toMatchObject({side,tooClose:!!rule})
  expect(state.events.map(event => event.rule)).toEqual(rule ? [rule] : [])
  expect((await playRecording(packReplay(recording))).state).toEqual(state)
  expect(reconstruct(recording).at(-1)).toEqual(state)
})

it('measures five metres from either extended edge to the nearest corner and keeps the opposite kerb continuous',() => {
  const variant = parking.scenarios.junction
  const {junction} = variant
  const start = {...startParking(variant),x:2.55,beganTurn:true}
  const commit:Input = {...neutral,brake:true,selectGear:'P'}
  for (const direction of [-1,1]) {
    const z = junction.z+direction*(junction.width/2+5+2.2)
    expect(stepParking({...start,z},commit)).toMatchObject({outcome:'finished',events:[]})
    const angled = {...start,z,heading:0.1}
    expect(stepParking(angled,commit).events.map(e => e.rule)).toEqual(['junctionGap'])
    expect(stepParking(angled,{...neutral,brake:true})).toMatchObject({outcome:'driving',events:[]})
  }
  const west = {...start,x:-parking.map.roadHalfWidth-7.2,z:junction.z,heading:-Math.PI/2}
  expect(parkingJunctionPosition(west)).toMatchObject({side:'side-street',tooClose:false})
  expect(stepParking({...west,x:-parking.map.roadHalfWidth},neutral).outcome).toBe('driving')
  expect(stepParking({...start,x:parking.map.roadHalfWidth,z:junction.z},neutral).outcome).toBe('collision')
})

it.each([
  ['passenger',250,'C37','noStopping'],['passenger',305,'C38',undefined],['passenger',420,'E2',undefined],
  ['shopping',250,'C37','noStopping'],['shopping',305,'C38','noParking'],['shopping',420,'E2',undefined],
] as const)('drives the %s task to tick %i and applies %s at the curb',async (key,stop,sign,rule) => {
  const variant = parking.scenarios[key]
  let state = startParking(variant)
  const recording = newRecording(85,variant.id)
  while (state.outcome === 'driving') {
    const t = state.tick
    const input:Input = {...neutral,gas:t >= 8 && t < 185,steer:t >= 60 && t < 72 ? 1 : t >= 92 && t < 98 ? -1 : 0,
      brake:t >= stop}
    if (t === 0) input.signal = 'right'
    if (t >= stop && !state.speed) input.selectGear = 'P'
    recording.inputs.push(input)
    state = stepParking(state,input)
  }
  expect(parkingSignAt(state)).toBe(sign)
  expect(state).toMatchObject({outcome:rule ? 'off-route' : 'finished',gear:'P'})
  expect(state.events.map(event => event.rule)).toEqual(rule ? [rule] : [])
  expect((await playRecording(packReplay(recording))).state).toEqual(state)
  expect(reconstruct(recording).at(-1)).toEqual(state)
})

it('ends each restriction when the full car clears the following sign, on the posted side only', () => {
  const start = {...startParking(parking.scenarios.passenger),x:2.55,beganTurn:true}
  const {noParkingZ,parkingPlaceZ} = parking.map.shopFront
  for (const [z,preceding,next] of [[noParkingZ,'C37','C38'],[parkingPlaceZ,'C38','E2']] as const) {
    const beyond = {...start,z:z-2.2}
    expect(parkingSignAt(beyond)).toBe(next)
    expect(parkingSignAt({...beyond,heading:0.1})).toBe(preceding)
    expect(parkingSignAt({...beyond,z:beyond.z+0.01})).toBe(preceding)
    expect(parkingSignAt({...start,z,x:-2.55})).toBeUndefined()
  }
  const halt = stepParking({...start,z:7,speed:0.001},{...neutral,brake:true})
  expect(halt).toMatchObject({gear:'D',outcome:'driving',events:[{rule:'noStopping',tick:1}]})
  expect(stepParking(halt,{...neutral,brake:true}).events).toEqual(halt.events)
})

it.each([[290,'finished'],[410,'off-route']] as const)('drives to the shopfront and assesses the crossing distance when parking at tick %i', async (stop,outcome) => {
  const variant = parking.scenarios.crosswalk
  let state = startParking(variant)
  const record = newRecording(85,variant.id)
  while (state.outcome === 'driving') {
    const t = state.tick
    const input:Input = {...neutral,gas:t >= 8 && t < 145,steer:t >= 60 && t < 72 ? 1 : t >= 92 && t < 96 ? -1 : 0,
      brake:t >= stop}
    if (t === 0) input.signal = 'right'
    if (t >= stop && !state.speed) input.selectGear = 'P'
    record.inputs.push(input)
    state = stepParking(state,input)
  }
  expect(state).toMatchObject({outcome,gear:'P',speed:0})
  expect(state.events.map(event => event.rule)).toEqual(outcome === 'finished' ? [] : ['crosswalkGap'])
  expect(reconstruct(record).at(-1)).toEqual(state)
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('measures the full angled body, distinguishes the far side and only judges a committed parking choice', () => {
  const variant = parking.scenarios.crosswalk
  const start = {...startParking(variant),x:2.55,beganTurn:true}
  const near = variant.crosswalk.z + variant.crosswalk.depth/2
  const park:Input = {...neutral,brake:true,selectGear:'P'}
  const atFive = {...start,z:near+5+2.2}
  expect(stepParking(atFive,park)).toMatchObject({outcome:'finished',events:[]})
  expect(stepParking({...atFive,heading:0.1},park).events.map(e => e.rule)).toContain('crosswalkGap')
  const tooNear = {...atFive,z:atFive.z-0.01}
  expect(stepParking(tooNear,{...neutral,brake:true})).toMatchObject({outcome:'driving',events:[]})
  expect(stepParking(tooNear,park).events.map(e => e.rule)).toEqual(['crosswalkGap'])
  expect(stepParking({...start,z:near+1},park).events.map(e => e.rule)).toEqual(['onCrosswalk'])
  const after = {...start,z:variant.crosswalk.z-variant.crosswalk.depth/2-3}
  expect(parkingCrosswalkPosition(after)).toMatchObject({side:'after',tooClose:false})
  expect(stepParking(after,park).events.map(e => e.rule)).toEqual(['curbPosition'])
})
const maneuvers = {
  square:[200,392,414], angled:[201,302,442], parallel:[10,245,393],
}
function drive(key:keyof typeof maneuvers, prepare = true) {
  const variant = parking.scenarios[key]
  let s = startParking(variant)
  const recording = newRecording(85,variant.id)
  const [startTurn,straighten,stop] = maneuvers[key]
  const reverse = variant.reverseEntry
  while (s.outcome === 'driving') {
    const t = s.tick
    const input:Input = {...neutral,
      gas:t>=10 && t<stop && (t<75 || t%60<(reverse?23:12)),
      steer:t>=startTurn && t<straighten ? 1 : reverse && t>=straighten && t<stop ? -1 : 0,
      brake:t>=stop || (reverse && t===3)}
    if (t===0 && prepare) input.signal = 'right'
    if (t===2 && prepare) input.check = 'mirror-center'
    if (reverse && t===3) input.selectGear = 'R'
    if (t>=stop && s.speed===0) input.selectGear = 'P'
    recording.inputs.push(input)
    s = stepParking(s,input)
  }
  return {s,recording}
}
it.each(['square','angled','parallel'] as const)('drives the %s maneuver, parks and reproduces the complete drive', key => {
  const {s,recording} = drive(key)
  expect(s).toMatchObject({outcome:'finished',gear:'P',speed:0,events:[],reversedIntoSpace:key==='parallel'})
  expect(parkingPosition(s)).toEqual({inside:true,aligned:true})
  expect(reconstruct(recording).at(-1)).toEqual(s)
})
it('grades the missing signal and rear observation even when the final parallel position is correct', () => {
  const {s,recording} = drive('parallel',false)
  expect(s.events.map(e=>e.rule)).toEqual(['rear','signal'])
  expect(assess(s).suggestion).toBe(s.scenarioId)
  for (const event of s.events) expect(reconstruct(recording)[event.tick].eventTick).not.toBeNull()
})
it('requires the full vehicle inside the marked space, correct heading and actual reverse entry', () => {
  const v = parking.scenarios.parallel, s = startParking(v)
  const commit = {...neutral,brake:true,selectGear:'P' as const}
  const grade = (x:number,heading:number) => stepParking({...s,beganTurn:true,x,z:v.space.z,heading},commit)
  expect(grade(v.space.x-0.7,0).events.map(e=>e.rule)).toContain('position')
  expect(grade(v.space.x,Math.PI).events.map(e=>e.rule)).toContain('alignment')
  expect(grade(v.space.x,0)).toMatchObject({outcome:'off-route',events:[{rule:'reverse'}]})
  expect(stepParking({...s,speed:1},commit)).toMatchObject({gear:'D',outcome:'driving'})
})
it('distinguishes contact with a parked car from contact with the pavement', () => {
  const v = parking.scenarios.angled, s = startParking(v)
  const hit = stepParking({...s,...v.traffic[0],heading:Math.PI/4},neutral)
  expect(hit).toMatchObject({outcome:'collision',events:expect.arrayContaining([{tick:1,rule:'contact'}])})
  const kerb = stepParking({...s,x:parking.map.roadHalfWidth+v.bayWidth,z:0},neutral)
  expect(kerb).toMatchObject({outcome:'collision',events:expect.arrayContaining([{tick:1,rule:'kerb'}])})
})
it('rejects overlapping spaces or a painted space protruding over the kerb', () => {
  const overlap = structuredClone(parking)
  overlap.scenarios.parallel.traffic[0].z = -4
  expect(() => readParkingRoads(overlap)).toThrow('.traffic')
  const bad = structuredClone(parking)
  bad.scenarios.angled.bayWidth -= 2
  expect(() => readParkingRoads(bad)).toThrow('.space')
})
