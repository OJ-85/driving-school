import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { startSession } from '../src/sim/replay'
import { startRoad } from '../src/sim/exam-route'
import { startFreeDrive, stepFreeDrive } from '../src/sim/free-driving'
import { crossings, startCrossing, stepCrossing } from '../src/sim/crossing'
import { startRoundabout } from '../src/sim/roundabout'
import { circulatingPose } from '../src/sim/roundabout-road'
import { HZ, neutral } from '../src/sim/vehicle'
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

it('draws each neighbourhood car around the last turn of its circuit', () => {
  let state = stepFreeDrive(startFreeDrive(1,85,27,'busy'),neutral)
  state = stepFreeDrive({...state,z:-22},neutral)
  const cars = (s: typeof state) => [s.neighbour!, ...s.districtTraffic!.cars]
  const frames = [state]
  const checked = new Set<number>()
  let sawStop = false
  for (let tick = 0; tick < 6000 && checked.size < 3; tick++) {
    const previous = cars(state)
    state = stepFreeDrive(state,neutral)
    frames.push(state)
    if (frames.length > 2*HZ+1) frames.shift()
    cars(state).forEach((current,i) => {
      if (!sawStop && current.brakingForStop && current.speed === 0) {
        expect(debugTraffic(state)[i]).toMatchObject({waiting:true, path:[], action:expect.stringContaining('Pysähtynyt pysäytysviivalle')})
        sawStop = true
      }
      if (current.distance >= previous[i].distance || checked.has(i)) return
      const start = cars(frames[0])[i]
      const intent = debugTraffic(frames[0])[i]
      expect(start.signalling).toBe(true)
      expect(intent.position).toEqual({x:start.x,z:start.z})
      expect(intent.path).toHaveLength(4)
      for (const [j,point] of intent.path.entries()) {
        const actual = cars(frames[(j+1)*HZ/2])[i]
        expect(actual.speed).toBe(start.speed)
        expect(point.x).toBeCloseTo(actual.x,8)
        expect(point.z).toBeCloseTo(actual.z,8)
      }
      expect(intent.action).toContain('vasemmalle')
      checked.add(i)
    })
  }
  expect(checked.size).toBe(3)
  expect(sawStop).toBe(true)
})
