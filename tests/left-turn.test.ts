import { beforeAll, describe, expect, it } from 'vitest'
import { leftTurnDraft } from '../src/content/authored-turns'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { assess, eventsFor } from '../src/learning/assessment'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { leftTurn, startLeftTurn, stepLeftTurn, type LeftTurnState } from '../src/sim/left-turn'
import { authoredRecording, newRecording, reconstruct, startRecording, type Recording } from '../src/sim/replay'
import { HZ, neutral, type Input } from '../src/sim/vehicle'
import { protectedTurnLights } from '../src/sim/traffic-lights'
import { junctionNetwork } from '../src/content/road-scenarios'
import { turnCue } from '../src/view/exercises'

beforeAll(prepareCollisions)

function drive(waitTicks: number, prepare = true, version: Recording['version'] = 36,
  variant: keyof typeof leftTurn.scenarios = 'standard', edited?: Recording) {
  const record = edited ?? newRecording(85, leftTurn.scenarios[variant].id)
  record.version = version
  let s = startRecording(record) as LeftTurnState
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
  it.each([
    ['standard',false,22,0,250,22], ['standard',false,234,1,559,39], ['protected',false,14,0,222,7],
    ['standard',true,88,1,414,44], ['protected',true,24,0,259,14],
  ] as const)('measures a pass in %s (edited %s) after %i ticks', async (variant,edited,delay,actor,tick,cm) => {
    const source = edited ? authoredRecording({...leftTurnDraft(variant),firstDistanceM:32,oncomingGapM:25})
      : newRecording(85,leftTurn.scenarios[variant].id)
    expect(source.version).toBe(edited ? 37 : 36)
    const {s,record} = drive(delay,true,source.version,variant,source)
    expect(s.outcome).toBe('finished')
    const passes = s.events.filter(event => event.closePass)
    expect(passes).toHaveLength(1)
    expect(passes[0]).toMatchObject({tick,actor,rule:'nearMiss'})
    const packed = packReplay(record)
    const frame = (await playRecording(packed,tick)).state as LeftTurnState
    const shapes = collisionEngine()
    const gap = shapes.car.contactShape({x:frame.x,y:frame.z},frame.heading,shapes.car,
      {x:leftTurn.map.laneX,y:frame.traffic[actor].z},Math.PI,1)!.distance
    expect(passes[0].closePass!.gap).toBeCloseTo(gap,5)
    expect(Math.round(gap*100)).toBe(cm)
    expect(passes[0].closePass!.speedKmh).toBeCloseTo(frame.speed*3.6)
    for (const [language,suffix] of [['fi',(actor+1)+'. auto'],['sv','bil '+(actor+1)],['en','car '+(actor+1)]] as const) {
      const row = eventsFor(s,language).find(event => event.tick===tick && event.severity==='vaaratilanne')
      expect(row?.title).toContain(suffix)
      expect(row?.tip).toContain(cm+' cm')
      expect(row?.tip).toContain(Math.round(frame.speed*3.6)+' km/h')
      expect(row?.practiceId).toBe(record.scenarioId)
    }
    expect((await playRecording(packed)).state).toEqual(s)
    const old = reconstruct({...record,version:edited ? 18 : 7}).at(-1) as LeftTurnState
    expect(old.events).toEqual(s.events.filter(event => !event.closePass))
    expect(old.traffic).toEqual(s.traffic)
    expect(old.x).toBe(s.x)
  })
  it.each([[0,0],[240,1]])('records contact without a near miss after %i ticks', (delay,actor) => {
    const {s} = drive(delay)
    expect(s.outcome).toBe('collision')
    expect(s.events.find(event=>event.rule==='contact')?.actor).toBe(actor)
    expect(s.events.some(event=>event.closePass)).toBe(false)
  })
  it('rejects mismatched left-turn recording headers', () => {
    const original = newRecording(85,leftTurn.scenarios.standard.id)
    const edited = authoredRecording(leftTurnDraft('protected'))
    for (const invalid of [{...original,version:37},{...edited,version:36},{...edited,authored:undefined},
      {...original,trafficDensity:'busy'},{...original,scenarioId:'koivula-cycle-turn'},{...edited,scenarioId:original.scenarioId}])
      expect(()=>startRecording(invalid)).toThrow()
  })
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
