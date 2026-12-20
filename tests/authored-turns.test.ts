import { beforeAll, expect, it } from 'vitest'
import { cycleTurnDraft, leftTurnDraft, turnLimits, type AuthoredCycleTurn, type AuthoredLeftTurn } from '../src/content/authored-turns'
import { readAuthoredScenario } from '../src/content/authored-scenario'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { authoredRecording, startRecording, reconstruct, advanceSession } from '../src/sim/replay'
import { protectedTurnLights } from '../src/sim/traffic-lights'
import { neutral, type Input } from '../src/sim/vehicle'
import { turnCue } from '../src/view/exercises'

beforeAll(prepareCollisions)

async function drive(draft: AuthoredCycleTurn | AuthoredLeftTurn, wait = 0, cap = 28.5) {
  const record = authoredRecording(readAuthoredScenario(JSON.parse(JSON.stringify(draft))))
  let state = startRecording(record)
  const left = draft.kind === 'left-turn'
  for (;;) {
    if (state.world !== 'cycle-turn' && state.world !== 'left-turn') throw Error('Wrong turn world')
    if (state.outcome !== 'driving') break
    const cue = turnCue(state)
    const input: Input = {...neutral, gas:state.tick >= wait && state.speed*3.6<cap, brake:state.tick < wait,
      steer:cue.startsWith('Ohjaa vasemmalle') ? -1 : cue.startsWith('Ohjaa oikealle') ? 1 : 0}
    if (state.tick === 2) input.signal = left ? 'left' : 'right'
    if (state.tick === 5) input.check = left ? 'mirror-left' : 'mirror-right'
    if (state.tick === 10) input.check = left ? 'shoulder-left' : 'shoulder-right'
    record.inputs.push(input)
    state = advanceSession(state,input,record.version)
  }
  expect(reconstruct(record).at(-1)).toEqual(state)
  expect((await playRecording(JSON.parse(JSON.stringify(packReplay(record))))).state).toEqual(state)
  return state
}

it.each(['standard','scooter'] as const)('retains the right-turn rider and their edited approach across a replay (%s)', async template => {
  const draft = {...cycleTurnDraft(template),riderKmh:18,riderDistanceM:16}
  expect(startRecording(authoredRecording(draft))).toMatchObject({riderKind:template === 'scooter' ? 'scooter' : 'bicycle',cyclistSpeed:5})
  const conflict = await drive(draft,0,Infinity)
  expect(conflict.events).toContainEqual(expect.objectContaining({rule:template === 'scooter' ? 'scooterYield' : 'yield'}))
  expect(await drive(draft,330)).toMatchObject({outcome:'finished',events:[]})
})

it('moves the left-turn conflict from the leading to the following car when the gap changes', async () => {
  const draft = leftTurnDraft('standard')
  expect((await drive(draft)).events).toContainEqual(expect.objectContaining({rule:'contact',actor:0}))
  const closer = {...draft,firstDistanceM:12,oncomingGapM:16}
  expect((await drive(closer)).events).toContainEqual(expect.objectContaining({rule:'contact',actor:1}))
  const custom = startRecording(authoredRecording({...closer,carKmh:18,firstKmh:21.6,secondKmh:28.8}))
  expect(custom).toMatchObject({speed:5,traffic:[{z:-12,speed:6},{z:-32.4,speed:8}]})
})

it('applies each selected arrow phase to the simulation and preserves the red-light event in replay', async () => {
  const draft = leftTurnDraft('protected')
  for (const initialArrow of ['red','red-amber','green','amber'] as const) {
    const state = startRecording(authoredRecording({...draft,initialArrow}))
    if (state.world !== 'left-turn') throw Error('Wrong turn world')
    expect(protectedTurnLights(0,state.signalOffsetSeconds!).player).toBe(initialArrow)
  }
  expect(await drive({...draft,initialArrow:'green'})).toMatchObject({outcome:'finished',events:[]})
  expect((await drive(draft)).events).toContainEqual(expect.objectContaining({rule:'redLight'}))
})

it('rejects invalid actor placements, speeds, lights, and mismatched recording headers', () => {
  const left = leftTurnDraft('standard')
  for (const patch of [{template:'constructor'},{firstDistanceM:2},{firstDistanceM:110,oncomingGapM:12},{oncomingGapM:0},
    {firstKmh:31},{secondKmh:NaN},{initialArrow:'green'},{template:'protected',initialArrow:undefined}])
    expect(() => readAuthoredScenario({...left,...patch})).toThrow()
  for (const patch of [{riderDistanceM:-1},{riderDistanceM:turnLimits.riderDistance+1},{riderKmh:26}])
    expect(() => readAuthoredScenario({...cycleTurnDraft('scooter'),...patch})).toThrow()
  const record = authoredRecording(left)
  for (const patch of [{version:7},{seed:0},{authored:undefined},{scenarioId:'koivula-cycle-turn'},{entryKmh:30}])
    expect(() => startRecording({...record,...patch})).toThrow()
})
