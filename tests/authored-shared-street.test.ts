import {beforeAll, expect, it} from 'vitest'
import {readAuthoredScenario} from '../src/content/authored-scenario'
import {sharedStreetDraft, streetUserLimits} from '../src/content/authored-shared-street'
import {packReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {playRecording} from '../src/sim/headless'
import {advanceSession, authoredRecording, reconstruct, startRecording} from '../src/sim/replay'
import {sharedStreet} from '../src/sim/shared-street'
import {neutral} from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it.each(['home','walk','cycle'] as const)('drives an imported %s encounter and replays its exact crossing or following movement', async template => {
  const bike = template === 'cycle'
  const draft = {...sharedStreetDraft(template), carKmh:18, streetUserKmh:bike ? 14.4 : 3.6, distancePastSignM:12}
  const record = authoredRecording(readAuthoredScenario(JSON.parse(JSON.stringify(draft))))
  let state = startRecording(record)
  expect(state).toMatchObject({world:'shared-street', scenarioId:sharedStreet.scenarios[template].id,
    actorZ:sharedStreet.map.entryZ - 12, speed:5, cruise:bike ? 4 : 1})
  while (state.world === 'shared-street' && state.outcome === 'driving') {
    // Approach at walking speed, or follow the cyclist with room to slow down at the bollards.
    let target = bike ? 2 : 1.2
    if (!bike && state.z > state.actorZ && state.z - state.actorZ < 8 && state.actorX > -.3) target = 0
    if (template === 'walk' && state.z < -28) target = 0
    const input = {...neutral, gas:state.speed < target, brake:target === 0 || state.speed > target + .2}
    record.inputs.push(input)
    state = advanceSession(state,input,record.version)
  }
  expect(state).toMatchObject({outcome:'finished', events:[]})
  const frames = reconstruct(record)
  const movement = frames.find(frame => frame.world === 'shared-street' && frame.actorSpeed > 0)!
  const packed = JSON.parse(JSON.stringify(packReplay(record)))
  expect((await playRecording(packed,movement.tick)).state).toEqual(movement)
  expect((await playRecording(packed)).state).toEqual(state)
  if (bike) expect(frames.find(frame => frame.world === 'shared-street' && frame.actorZ < 0)).toMatchObject({actorSpeed:1.92})
})

it('moves pedestrian arrival with the authored crossing point and pace', () => {
  function crossing(distancePastSignM:number, streetUserKmh:number) {
    const record = authoredRecording({...sharedStreetDraft('home'),distancePastSignM,streetUserKmh})
    record.inputs = Array.from({length:500},() => ({...neutral,gas:true}))
    return reconstruct(record).filter(frame => frame.world === 'shared-street')
  }
  const near = crossing(6,3.6), far = crossing(35,3.6), fast = crossing(6,7.2)
  const start = near.findIndex(frame => frame.startedAt !== null)
  expect(start).toBeGreaterThan(0)
  expect(far.findIndex(frame => frame.startedAt !== null)).toBeGreaterThan(start)
  expect(fast[start+20].actorX).toBeLessThan(near[start+20].actorX)
})

it.each(['walk','cycle'] as const)('checks imported %s parameters against the signed street and confirms its recording header', template => {
  const draft = sharedStreetDraft(template)
  const {minKmh,maxKmh,maxDistanceM} = streetUserLimits(template)
  for (const patch of [{template:'constructor'}, {distancePastSignM:-1}, {distancePastSignM:maxDistanceM+.1},
    {streetUserKmh:minKmh-.1}, {streetUserKmh:maxKmh+.1}, {distancePastSignM:'1'}, {carKmh:NaN}]) {
    expect(() => readAuthoredScenario({...draft,...patch})).toThrow()
  }
  const record = authoredRecording(draft)
  for (const patch of [{version:18},{scenarioId:sharedStreet.scenarios.home.id},{seed:0},{authored:undefined},{trafficDensity:'busy'}])
    expect(() => startRecording({...record,...patch})).toThrow()
})
