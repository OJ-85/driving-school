import { beforeAll, describe, expect, it } from 'vitest'
import { assess } from '../src/learning/assessment'
import { prepareCollisions } from '../src/sim/collisions'
import { leftTurn, startLeftTurn, stepLeftTurn, type LeftTurnState } from '../src/sim/left-turn'
import { newRecording, reconstruct } from '../src/sim/replay'
import { HZ, neutral, type Input } from '../src/sim/vehicle'
import { protectedTurnLights } from '../src/sim/traffic-lights'
import { junctionNetwork } from '../src/content/road-scenarios'
import { turnCue } from '../src/view/exercises'

beforeAll(prepareCollisions)

function drive(waitTicks: number, prepare = true, version: 1 | 2 | 3 | 4 | 7 = 7, variant: keyof typeof leftTurn.scenarios = 'standard') {
  const record = newRecording(85, leftTurn.scenarios[variant].id)
  expect(record.version).toBe(7)
  record.version = version
  let s = startLeftTurn(record.seed, leftTurn.scenarios[variant])
  let cross: LeftTurnState | undefined
  while (s.outcome === 'driving') {
    const cue = turnCue(s)
    const input: Input = { ...neutral, gas: s.tick >= waitTicks, brake: s.tick < waitTicks,
      steer: cue.startsWith('Ohjaa vasemmalle') ? -1 : cue.startsWith('Ohjaa oikealle') ? 1 : 0 }
    if (prepare && s.tick === 2) input.signal = 'left'
    if (prepare && s.tick === 5) input.check = 'mirror-left'
    if (prepare && s.tick === 10) input.check = 'shoulder-left'
    record.inputs.push(input)
    s = stepLeftTurn(s, input, version)
    if (!cross && s.x <= leftTurn.map.laneX) cross = s
  }
  return { s, cross, record }
}

describe('left turn across oncoming traffic', () => {
  it('protects the left arrow from both oncoming and cross traffic throughout its cycle', () => {
    for (let second=0; second<42; second++) {
      const lights = protectedTurnLights(second*HZ,0)
      expect(Object.values(lights).filter(light => light !== 'red').length).toBeLessThanOrEqual(1)
    }
    expect(protectedTurnLights(0,0).oncoming).toBe('green')
    expect(protectedTurnLights(13*HZ,0).player).toBe('red-amber')
    expect(protectedTurnLights(14*HZ,0).player).toBe('green')
    expect(protectedTurnLights(22*HZ,0).player).toBe('amber')
    expect(protectedTurnLights(28*HZ,0).cross).toBe('green')
  })
  it('turns on its own arrow beside stopped oncoming traffic and replays the same outcome', () => {
    const {s,cross,record} = drive(9*HZ,true,7,'protected')
    expect(s).toMatchObject({outcome:'finished',events:[]})
    expect(cross!.traffic[1].z+2.2).toBeLessThanOrEqual(-junctionNetwork.lineZ + 0.00001)
    expect(cross!.traffic[1].speed).toBeLessThan(0.1)
    expect(assess(s,'en').scores.map(row=>row.strength)).toContain('You followed the left-turn arrow and checked your blind spot.')
    expect(protectedTurnLights(cross!.tick, cross!.signalOffsetSeconds!).player).toBe('green')
    expect(reconstruct(record).at(-1)).toEqual(s)
    const violation = drive(0,true,7,'protected')
    const event = violation.s.events.find(e => e.rule === 'redLight')!
    expect(protectedTurnLights(event.tick,violation.s.signalOffsetSeconds!).player).toBe('red')
    expect(reconstruct(violation.record).at(-1)).toEqual(violation.s)
  })
  it('evaluates yellow at the change using the leading corner of the turning vehicle', () => {
    const start = startLeftTurn(85,leftTurn.scenarios.protected)
    const heading = -0.07
    const limit = junctionNetwork.lineZ + 2.2*Math.cos(heading) + 0.9*Math.abs(Math.sin(heading))
    const onset = (22 - start.signalOffsetSeconds!) * HZ
    const near = {...start, heading, z:limit+0.01, tick:onset-1, traffic:[]}
    expect(stepLeftTurn(near,neutral)).toMatchObject({amberCommitted:true,events:[]})
    const afterChange = stepLeftTurn({...near,tick:onset,amberCommitted:false},neutral)
    expect(afterChange.events.map(e => e.rule)).toContain('amberLight')
    expect(stepLeftTurn({...near,tick:(13-start.signalOffsetSeconds!)*HZ},neutral).events.map(e => e.rule)).toContain('redLight')
  })
  it('can use the gap between the two cars and end aligned in the westbound lane', () => {
    const { s, cross, record } = drive(100)
    expect(s, JSON.stringify(s)).toMatchObject({ outcome: 'finished', signal: 'off', events: [] })
    expect(cross!.traffic[0].z).toBeGreaterThan(cross!.z + 4)
    expect(cross!.traffic[1].z).toBeLessThan(cross!.z - 4)
    expect(s.z).toBeGreaterThan(-3.2)
    expect(s.z).toBeLessThan(-0.9)
    expect(assess(s,'sv').scores.map(row=>row.strength)).toContain('Du kontrollerade spegeln och döda vinkeln före svängen.')
    expect(assess(s,'en').scores.map(row=>row.strength)).toContain('You checked your mirror and blind spot before turning.')
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it('also allows waiting until both oncoming cars have passed', () => {
    const { s, cross } = drive(620)
    expect(s).toMatchObject({ outcome: 'finished', events: [] })
    expect(cross!.traffic[1].z).toBeGreaterThan(cross!.z + 4)
  })
  it.each([[0,0],[300,1]])('waiting %i ticks conflicts with car index %i', (wait, actor) => {
    const { s, record } = drive(wait)
    const event = s.events.find(e => (e.rule === 'yield' || e.rule === 'contact') && e.actor === actor)
    expect(event, JSON.stringify(s)).toBeDefined()
    const frame = reconstruct(record)[event!.tick] as LeftTurnState
    expect(frame.traffic[actor].brakingForPlayer || frame.outcome === 'collision').toBe(true)
    expect(frame.events.find(e => e.rule === event!.rule && e.actor === actor)).toEqual(event)
    expect(s.events.filter(e => e.rule === event!.rule && e.actor === actor)).toHaveLength(1)
  })
  it.each([[0, 0, 198], [240, 1, 560]])('replays contact after a %i-tick wait with actor %i at tick %i', (delay, actor, tick) => {
    for (const version of [1, 2] as const) {
      const { record, s } = drive(delay, true, version)
      expect(s).toMatchObject({ tick, outcome: 'collision' })
      expect(s.events).toContainEqual({ rule: 'contact', actor, tick })
      const frames = reconstruct(record)
      expect(frames[tick - 1].outcome).toBe('driving')
      expect(frames[tick]).toEqual(s)
    }
  })
  it('assesses mirror, blind spot and indicator separately on a clear turn', () => {
    expect(drive(100, false).s.events.map(e => e.rule).sort()).toEqual(['mirror','shoulder','signal'])
  })
  it('identifies wide positioning independently of a wrong exit or crossing the kerb', () => {
    const start = startLeftTurn(85)
    const wide = stepLeftTurn({ ...start, z: 3.2, x: 2.8, heading: -0.13 }, neutral)
    expect(wide.events.map(e => e.rule)).toContain('position')
    expect(wide.outcome).toBe('driving')
    for (const [x,z,rule] of [[5,2,'route'],[-5,2,'route'],[-5,-6,'route'],[1.4,-7,'laneArrow']] as const) {
      const approach = { ...start, x, z }
      const wrong = stepLeftTurn(approach, neutral)
      expect(wrong.outcome).toBe('off-route')
      expect(wrong.events.at(-1)?.rule).toBe(rule)
      expect(stepLeftTurn(approach, neutral,4).events.at(-1)?.rule).toBe('route')
    }
  })
  it('queues behind the blocked lead car and lets both resume when the player clears', () => {
    let s = startLeftTurn(85)
    s = { ...s, x: leftTurn.map.laneX, z: -1.85, heading: -Math.PI / 2, gear: 'P', speed: 0 }
    for (let i = 0; i < 1200; i++) {
      s = stepLeftTurn(s, neutral)
      expect(s.traffic[0].z - s.traffic[1].z).toBeGreaterThanOrEqual(5.39)
    }
    expect(s.outcome).toBe('driving')
    expect(s.traffic.map(car => car.speed)).toEqual([0,0])
    expect(s.events.filter(e => e.rule === 'yield').map(e => e.actor)).toEqual([0])
    s = { ...s, x: -10 }
    for (let i = 0; i < 180; i++) s = stepLeftTurn(s, neutral)
    expect(s.traffic.every(car => car.speed > 0)).toBe(true)
  })
  it('records actual overlap independently of braking and holds the last collision frame', () => {
    const start = startLeftTurn(85)
    const traffic = start.traffic.map((actor,i) => ({ ...actor, z: i === 0 ? 0 : -40 }))
    const hit = stepLeftTurn({ ...start, x: leftTurn.map.laneX, z: 0, heading: -Math.PI / 2, traffic }, neutral)
    expect(hit.outcome).toBe('collision')
    expect(hit.events).toContainEqual({ rule: 'contact', actor: 0, tick: 1 })
    expect(stepLeftTurn(hit, neutral)).toBe(hit)
  })
})
