import { beforeAll, expect, it } from 'vitest'
import { freeDriveId } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { startFreeDrive, stepFreeDrive } from '../src/sim/free-driving'
import { playRecording } from '../src/sim/headless'
import { junctions } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it('records a single failure to yield and the first contact, and preserves earlier quiet-road replays',async () => {
  const record=newRecording(85,freeDriveId)
  record.inputs=Array(550).fill({...neutral,gas:true})
  const frames=reconstruct(record)
  const end=frames.at(-1)!
  if (end.world!=='free-drive') throw Error('Wrong world')
  expect(end.outcome).toBe('collision')
  expect(end.events.map(e=>e.rule)).toEqual(['speed','yield','contact'])
  const [,failure,contact]=end.events
  expect(failure.tick).toBeLessThan(contact.tick)
  expect(contact.tick).toBe(end.tick)
  for (const language of ['fi','sv','en'] as const) {
    const [,priority,impact]=assess(end,language).events
    expect(priority.practiceId).toBe(junctions.right.id)
    expect(priority.section).toContain('24')
    expect(impact.section).toBe('4 §')
    expect(impact.title).toContain(contact.street)
  }
  record.inputs.length=end.tick
  expect((await playRecording(packReplay(record))).state).toEqual(end)
  const old=await playRecording(packReplay({...record,version:21}))
  expect(old.state).toMatchObject({world:'free-drive',outcome:'driving'})
  expect(old.state).not.toHaveProperty('neighbour')
  expect(startFreeDrive(1,86).neighbour?.x).not.toBe(startFreeDrive(1,85).neighbour?.x)
})

it('allows a safe crossing after waiting and gives way to a driver approaching from the right',() => {
  let waiting=startFreeDrive(0)
  let stoppedForTraffic=false
  for (let t=0;t<1200 && waiting.z>=-20;t++) {
    const brake=waiting.z<26 && waiting.neighbour!.x>-6
    waiting=stepFreeDrive(waiting,{...neutral,brake,gas:!brake && waiting.speed<8})
    stoppedForTraffic ||= brake && waiting.speed===0
  }
  expect(stoppedForTraffic).toBe(true)
  expect(waiting.z).toBeLessThan(-20)
  expect(waiting.events).toEqual([])
  let priority={...startFreeDrive(0),x:-2.5,z:-68,heading:Math.PI,speed:4}
  let stopped=false
  for (let t=0;t<800;t++) {
    priority=stepFreeDrive(priority,{...neutral,gas:priority.speed<8})
    stopped ||= priority.neighbour!.speed===0 && priority.neighbour!.x>5
  }
  expect(stopped).toBe(true)
  expect(priority.z).toBeGreaterThan(30)
  expect(priority.neighbour!.x).toBeLessThan(0)
  expect(priority.events).toEqual([])
})

it('leaves room behind a stopped car and follows once the driver moves off',() => {
  let state={...startFreeDrive(0),x:15,z:-2.5,heading:-Math.PI/2}
  for (let t=0;t<700;t++) state=stepFreeDrive(state,neutral)
  expect(state.neighbour!.speed).toBe(0)
  const gap=state.neighbour!.x-state.x
  expect(gap).toBeGreaterThan(5)
  expect(gap).toBeLessThan(7)
  for (let t=0;t<300;t++) state=stepFreeDrive(state,{...neutral,gas:state.speed<6})
  expect(state.neighbour!.speed).toBeGreaterThan(5)
  expect(state.neighbour!.x-state.x).toBeGreaterThan(4.4)
  expect(state.events).toEqual([])
})

it('continues around all four corners, signalling on approach and returning to Torikatu',() => {
  let state=startFreeDrive(0), signals=0, laps=0
  for (let t=0;t<4800;t++) {
    const previous=state.neighbour!
    state=stepFreeDrive(state,neutral)
    const car=state.neighbour!
    if (car.signalling && !previous.signalling) signals++
    if (car.distance<previous.distance) laps++
    if (Math.hypot(car.x-previous.x,car.z-previous.z)>0.126) throw Error('Discontinuous traffic route')
  }
  expect(laps).toBe(1)
  expect(signals).toBe(4)
  expect(state.neighbour!.z).toBe(-2.5)
  expect(state.events).toEqual([])
})
