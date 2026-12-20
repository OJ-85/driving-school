import { beforeAll, describe, expect, it } from 'vitest'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { startRoundabout, stepRoundabout, type RoundaboutState } from '../src/sim/roundabout'
import { circulatingPose, roundabout, roundaboutSteering } from '../src/sim/roundabout-road'
import { authoredRecording, newRecording, reconstruct, startRecording, type Recording } from '../src/sim/replay'
import { readAuthoredScenario, roundaboutDraft, type RoundaboutTemplate } from '../src/content/authored-scenario'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { assess, eventsFor } from '../src/learning/assessment'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

async function verifyPass(s:RoundaboutState,record:Recording,tick:number,cm:number) {
  expect(s.outcome).toBe('finished')
  const passes = s.events.filter(event=>event.closePass)
  expect(passes).toHaveLength(1)
  expect(passes[0]).toMatchObject({tick,rule:'nearMiss'})
  const saved = packReplay(record)
  const frame = (await playRecording(saved,tick)).state as RoundaboutState
  const actor = circulatingPose(frame.trafficDistance,frame.scenarioId), shapes=collisionEngine()
  const gap = shapes.car.contactShape({x:frame.x,y:frame.z},frame.heading,shapes.car,{x:actor.x,y:actor.z},actor.heading,1)!.distance
  expect(passes[0].closePass!.gap).toBeCloseTo(gap,5)
  expect(Math.round(gap*100)).toBe(cm)
  expect(passes[0].closePass!.speedKmh).toBeCloseTo(frame.speed*3.6)
  for(const language of ['fi','sv','en'] as const) {
    const row=eventsFor(s,language).find(e=>e.tick===tick && e.severity==='vaaratilanne')
    expect(row?.tip).toContain(cm+' cm')
    expect(row?.tip).toContain(Math.round(frame.speed*3.6)+' km/h')
    expect(row?.practiceId).toBe(record.scenarioId)
  }
  expect((await playRecording(saved)).state).toEqual(s)
  const legacy=reconstruct({...record,version:record.authored ? 17 : 2}).at(-1) as RoundaboutState
  expect(legacy.events).toEqual(s.events.filter(e=>!e.closePass && e.rule!=='speed'))
  expect(legacy.trafficDistance).toBe(s.trafficDistance)
}

describe('authored roundabout exercises', () => {
  function run(template: RoundaboutTemplate, entryGapM: number, cruiseKmh=27) {
    const draft = {...roundaboutDraft(template), entryGapM, circulatingKmh:21.6}
    const record = authoredRecording(readAuthoredScenario(JSON.parse(JSON.stringify(draft))))
    let s = startRecording(record) as RoundaboutState
    while (s.outcome === 'driving') {
      const signalPhase = template === 'first' ? 'approach' : template === 'third' ? 'past-second' : 'past-first'
      const input: Input = {...neutral, gas:s.speed*3.6<cruiseKmh, steer:roundaboutSteering(s)}
      if (s.phase === signalPhase && s.signal === 'off') input.signal = 'right'
      record.inputs.push(input)
      s = stepRoundabout(s,input)
    }
    return {s,record}
  }
  it.each(['first','standard','third'] as const)('drives the %s exit cleanly when the circulating car has passed', template => {
    const {s,record} = run(template,0)
    expect(s).toMatchObject({scenarioId:roundabout.scenarios[template].id,outcome:'finished',events:[]})
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it('changes the actual merge conflict with the traffic gap and reproduces it from a saved drive', async () => {
    const {s,record} = run('third',16)
    expect(s.outcome).toBe('collision')
    expect(s.events.map(event => event.rule)).toEqual(['yield','contact'])
    expect((await playRecording(JSON.parse(JSON.stringify(packReplay(record))))).state).toEqual(s)
  })
  it('replays the measured pass in an edited third-exit drive',async()=>{
    const {s,record}=run('third',19,Infinity)
    expect(record.version).toBe(75)
    await verifyPass(s,record,203,35)
  })
  it('uses the edited speeds, isolates the draft and rejects incompatible replay metadata', () => {
    const draft = {...roundaboutDraft('standard'),carKmh:18,circulatingKmh:10.8}
    const record = authoredRecording(draft)
    draft.carKmh = 0
    expect(startRecording(record)).toMatchObject({speed:5,trafficSpeed:3,trafficCruise:3})
    for (const change of [{entryGapM:-1},{entryGapM:32},{carKmh:33},{circulatingKmh:Infinity},{circulatingKmh:0},{template:'constructor'}])
      expect(() => readAuthoredScenario({...draft,...change})).toThrow()
    for (const change of [{version:16},{version:38},{version:37},{authored:undefined},{scenarioId:roundabout.scenarios.first.id},{trafficDensity:'busy'},{seed:0}])
      expect(() => startRecording({...record,...change})).toThrow()
  })
})

function drive(wait: number, signal: 'early' | 'timely' | 'none', version: Recording['version'] = 74, cruiseKmh=27) {
  const record = newRecording(85, roundabout.scenarios.standard.id)
  expect(record.version).toBe(74)
  record.version = version
  let s = startRoundabout(record.seed)
  let startedSignal = false
  const phases = new Set([s.phase])
  while (s.outcome === 'driving') {
    const input: Input = { ...neutral, gas: s.tick >= wait && s.speed*3.6<cruiseKmh, brake: s.tick < wait, steer: roundaboutSteering(s) }
    if (!startedSignal && ((signal === 'timely' && s.phase === 'past-first') || signal === 'early')) {
      input.signal = 'right'
      startedSignal = true
    }
    record.inputs.push(input)
    s = stepRoundabout(s, input, version)
    phases.add(s.phase)
  }
  return { s, phases: [...phases], record }
}
describe('single-lane roundabout, second exit', () => {
  it('opens the near miss on the closest approach to the circulating car',async()=>{
    const {s,record}=drive(24,'timely',74,Infinity)
    await verifyPass(s,record,309,23)
    expect(()=>startRecording({...record,scenarioId:'koivula-left-turn'})).toThrow()
    expect(()=>startRecording({...record,version:39})).toThrow()
  })
  it('lets the driver wait for a gap, circulate and signal for the second exit', () => {
    const { s, phases, record } = drive(230,'timely')
    expect(s,JSON.stringify(s)).toMatchObject({ outcome: 'finished', events: [] })
    expect(phases).toEqual(['approach','ring','past-first','exit'])
    expect(assess(s).scores.map(row => row.grade)).toEqual([5, 5, 5, 5])
    expect(s.z).toBeLessThanOrEqual(-roundabout.triggers.finishDistance)
    expect(s.x).toBeGreaterThan(0.9)
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it.each([1, 2] as const)('replays a forced brake and the circulating car contact in version %i', version => {
    const { s, record } = drive(0, 'timely', version, Infinity)
    expect(s).toMatchObject({ outcome: 'collision', tick: 193 })
    expect(s.events).toContainEqual({ rule: 'contact', tick: 193 })
    expect(s.events.some(event=>event.closePass)).toBe(false)
    expect(reconstruct(record).at(-1)).toEqual(s)
    const event = s.events.find(e => e.rule === 'yield')
    expect(event,JSON.stringify(s)).toBeDefined()
    const frame = reconstruct(record)[event!.tick] as RoundaboutState
    expect(assess(s).suggestion).toBe(s.scenarioId)
    expect(frame.braking).toBe(true)
    expect(s.events.filter(e => e.rule === 'yield')).toHaveLength(1)
  })
  it.each([['early','early'],['none','signal']] as const)('scores a %s exit indicator independently of yielding', (choice,rule) => {
    const { s } = drive(230,choice)
    expect(s.outcome).toBe('finished')
    expect(s.events.map(e => e.rule)).toEqual([rule])
  })
  it('cuts off a wrong-way drive, island crossing and first-exit diversion with distinct reasons', () => {
    const s = { ...startRoundabout(85), phase: 'ring' as const }
    for (const [pose,rule] of [
      [{x: 10,z: 0,heading: Math.PI},'direction'],
      [{x: 1,z: 0,heading: 0},'route'],
      [{x: 18,z: 2,heading: Math.PI/2},'exit'],
    ] as const) {
      const wrong = stepRoundabout({...s,...pose}, neutral)
      expect(wrong.outcome).toBe('off-route')
      expect(wrong.events.map(e => e.rule)).toContain(rule)
    }
  })
  it('permits a rolling entry when the circulating car has passed', () => {
    let s = startRoundabout(85)
    let lowestSpeed = s.speed
    while (s.outcome === 'driving') {
      const advance = s.z < 17 || s.phase !== 'approach'
      const input: Input = { ...neutral, gas: advance && s.speed*3.6<27, steer: roundaboutSteering(s) }
      if (s.phase === 'past-first' && s.signal === 'off') input.signal = 'right'
      s = stepRoundabout(s, input)
      lowestSpeed = Math.min(lowestSpeed, s.speed)
    }
    expect(s,JSON.stringify(s)).toMatchObject({outcome:'finished',events:[]})
    expect(lowestSpeed).toBeGreaterThan(0.5)
  })
  it('recognises the outer part of the circulating lane and detects a side brushing the island', () => {
    const s = startRoundabout(85)
    const outer = stepRoundabout({ ...s, x: 12, z: 0.3, heading: 0, speed: 0 }, neutral)
    expect(outer).toMatchObject({ phase: 'ring', outcome: 'driving' })
    const brush = stepRoundabout({ ...s, x: 7.5, z: 0, heading: 0, speed: 0 }, neutral)
    expect(brush.outcome).toBe('off-route')
    expect(brush.events.map(e => e.rule)).toContain('route')
  })
  it('checks contact between rotated car bodies and freezes the collision frame', () => {
    const s = startRoundabout(85)
    const car = circulatingPose(s.trafficDistance)
    const hit = stepRoundabout({...s,...car},neutral)
    expect(hit.outcome).toBe('collision')
    expect(hit.events.map(e => e.rule)).toContain('contact')
    expect(stepRoundabout(hit,neutral)).toBe(hit)
  })
})
