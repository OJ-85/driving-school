import { beforeAll, expect, it } from 'vitest'
import { cycleTurnDraft } from '../src/content/authored-turns'
import { eventsFor } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { cycleTurn, type CycleTurnState } from '../src/sim/cycle-turn'
import { playRecording } from '../src/sim/headless'
import { advanceSession, authoredRecording, newRecording, reconstruct, startRecording, type Recording } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { turnCue } from '../src/view/exercises'

beforeAll(prepareCollisions)

function drive(record:Recording,delay:number) {
  let state=startRecording(record)
  if (state.world!=='cycle-turn') throw Error('Expected a right turn')
  while (state.outcome==='driving') {
    const cue=turnCue(state)
    const input:Input={...neutral,gas:state.tick>=delay,brake:state.tick<delay,
      steer:cue.startsWith('Ohjaa oikealle') ? 1 : cue.startsWith('Ohjaa vasemmalle') ? -1 : 0}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as CycleTurnState
  }
  return state
}

it.each([
  ['standard',false,26,255,41],['scooter',false,9,222,29],
  ['standard',true,23,243,21],['scooter',true,22,240,15],
] as const)('measures a turning pass in %s (edited %s)',async(template,edited,delay,tick,cm)=>{
  const record=edited ? authoredRecording({...cycleTurnDraft(template),riderDistanceM:16,riderKmh:18}) : newRecording(85,cycleTurn.scenarios[template].id)
  const end=drive(record,delay)
  expect(end.outcome).toBe('finished')
  const passes=end.events.filter(e=>e.closePass)
  expect(passes).toHaveLength(1)
  expect(passes[0]).toMatchObject({tick,rule:template==='scooter' ? 'scooterNearMiss' : 'nearMiss'})
  const pass=passes[0].closePass!
  const packed=packReplay(record), frame=(await playRecording(packed,tick)).state as CycleTurnState
  expect(frame.heading).toBeGreaterThan(0.1)
  const shapes=collisionEngine()
  const gap=shapes.car.contactShape({x:frame.x,y:frame.z},frame.heading,shapes[frame.riderKind],{x:cycleTurn.map.trackX,y:frame.cyclistZ},0,1)!.distance
  expect(pass.gap).toBeCloseTo(gap,5)
  expect(Math.round(gap*100)).toBe(cm)
  expect(pass.speedKmh).toBeCloseTo(frame.speed*3.6)
  for(const lang of ['fi','sv','en'] as const) {
    const row=eventsFor(end,lang).find(e=>e.tick===tick && e.severity==='vaaratilanne')
    expect(row?.practiceId).toBe(record.scenarioId)
    expect(row?.tip).toContain(cm+' cm')
    expect(row?.tip).toContain(Math.round(pass.speedKmh)+' km/h')
  }
  expect((await playRecording(packed)).state).toEqual(end)
  const old=reconstruct({...record,version:edited ? 18 : 7}).at(-1) as CycleTurnState
  expect(old.events).toEqual(end.events.filter(e=>!e.closePass && e.rule!=='speed'))
  expect(old.x).toBe(end.x)
  expect(old.cyclistZ).toBe(end.cyclistZ)
})

it.each([['standard',9],['scooter',15]] as const)('keeps clear turns and impacts distinct for %s', (template,delay)=>{
  const fresh=()=>newRecording(85,cycleTurn.scenarios[template].id)
  const safe=drive(fresh(),330), impact=drive(fresh(),delay)
  expect(safe.outcome).toBe('finished')
  expect(impact.outcome).toBe('collision')
  expect([...safe.events,...impact.events].some(e=>e.closePass)).toBe(false)
})

it('validates current and legacy right-turn headers',()=>{
  const edited=authoredRecording(cycleTurnDraft('scooter'))
  const standard=newRecording(85,cycleTurn.scenarios.scooter.id)
  expect([standard.version,edited.version]).toEqual([76,77])
  for (const invalid of [{...standard,version:35},{...edited,version:34},{...edited,authored:undefined},{...standard,trafficDensity:'busy'},
    {...standard,scenarioId:'koivula-left-turn'},{...edited,scenarioId:cycleTurn.scenarios.standard.id}])
    expect(()=>startRecording(invalid)).toThrow()
})
