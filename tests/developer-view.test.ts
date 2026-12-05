import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { startSession } from '../src/sim/replay'
import { startRoad } from '../src/sim/exam-route'
import { startFreeDrive } from '../src/sim/free-driving'
import { crossings, startCrossing, stepCrossing } from '../src/sim/crossing'
import { startRoundabout } from '../src/sim/roundabout'
import { circulatingPose } from '../src/sim/roundabout-road'
import { neutral } from '../src/sim/vehicle'
import { exerciseChoices } from '../src/view/exercises'
import { debugNetwork } from '../src/view/debug-network'
import { debugTraffic } from '../src/view/debug-traffic'

beforeAll(prepareCollisions)

it('maps every exercise and its actors into finite world coordinates', () => {
  for (const state of [...exerciseChoices.map(choice => startSession(choice.id)), startRoad(), startFreeDrive(1)]) {
    const shapes = debugNetwork(state)
    expect(shapes.some(shape => shape.kind === 'road')).toBe(true)
    const points = [...shapes.flatMap(s => s.points), ...debugTraffic(state).flatMap(a => [a.position, ...a.path])]
    expect(points.every(p => Number.isFinite(p.x) && Number.isFinite(p.z))).toBe(true)
  }
  const route = startRoad()
  expect(debugNetwork(route).some(s => s.points.some(p => Math.hypot(p.x-route.x,p.z-route.z) > 1000))).toBe(true)
})

it('removes and restores the pedestrian movement arrow when the vehicle blocks and clears the crossing', () => {
  const start = startCrossing('walking', 85)
  const blocked = stepCrossing({ ...start, z: crossings.map.centerZ + 2.2, speed: 0, walkerX: start.x + 1.5 }, neutral)
  expect(debugTraffic(blocked)[0]).toMatchObject({ waiting: true, action: 'Odottaa auton väistämistä', path: [] })
  const clear = stepCrossing({ ...blocked, z: 12 }, neutral)
  const actor = debugTraffic(clear)[0]
  expect(actor.waiting).toBe(false)
  expect(actor.position.x).toBe(clear.walkerX)
  expect(actor.path[0].x).toBeLessThan(clear.walkerX)
})

it('draws the circulating vehicle along its curved route at its current speed', () => {
  const state = startRoundabout()
  const actor = debugTraffic(state)[0]
  expect(actor.position).toEqual(circulatingPose(state.trafficDistance))
  expect(actor.path.at(-1)).toEqual(circulatingPose(state.trafficDistance + 2*state.trafficSpeed))
})
