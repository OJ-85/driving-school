import { scanned } from './scan'
import { beforeAll, expect, it } from 'vitest'
import { junctionFile, junctionNetwork, readRoadScenarios } from '../src/content/road-scenarios'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral, start, step } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'
import { turningCarPose } from '../src/sim/unsignaled-turn'

beforeAll(prepareCollisions)

it('enters from the opposing Koivukatu lane and leaves on the eastbound Lehmustie lane', () => {
  const radius = junctionFile.scenarios.unsignaledTurn.turningCar.radius
  const north = junctionNetwork.incoming.get(junctionNetwork.through.to.id)!
  const east = Array.from(junctionNetwork.outgoing.get(junctionNetwork.player.to.id)!.values()).find(lane => lane.dx === 1)!
  expect(turningCarPose(0,radius)).toEqual({x:north.end.x,z:east.start.z-radius,heading:Math.PI})
  const exit = turningCarPose(radius*Math.PI/2,radius)
  expect(exit.x).toBeCloseTo(north.end.x+radius, 10)
  expect(exit.z).toBe(east.start.z)
  expect(exit.heading).toBe(Math.PI/2)
  const bad = structuredClone(junctionFile)
  bad.scenarios.unsignaledTurn.turningCar.startZ = 10
  expect(() => readRoadScenarios(bad)).toThrow(/turningCar/)
})

it.each([0,85,29001])('replays a safe response and a collision for seed %i', seed => {
  for (const wait of [false,true]) {
    const record = newRecording(seed, junctionFile.scenarios.unsignaledTurn.id)
    let state = start(seed, 'unsignaledTurn')
    while (state.outcome === 'driving') {
      const brake = wait && state.turner!.turnStartedAt !== null && state.turner!.x < state.x + 4
      const input = scanned(state.tick, {...neutral,brake,gas:!brake && state.speed*3.6<28 && (state.tick < 80 || state.turner!.x >= state.x + 4 || !wait)})
      record.inputs.push(input)
      state = step(state,input,true,true,true)
    }
    expect(state.outcome).toBe(wait ? 'finished' : 'collision')
    expect(state.events.map(event => event.rule)).toEqual(wait ? [] : ['turnContact'])
    expect(reconstruct(record).at(-1)).toEqual(state)
  }
  expect(start(seed,'empty').turner).toBeUndefined()
})
