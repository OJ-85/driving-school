import { beforeAll, expect, it } from 'vitest'
import { cycleCrossingId } from '../src/content/cycle-crossing-practice'
import { freeCycleCrossing, freeDriveId } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { startCycleCrossingPractice, stepFreeDrive } from '../src/sim/free-driving'
import { playRecording, scenarioIds } from '../src/sim/headless'
import { newRecording, startRecording } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it.each(['wait','maintain pace','accelerate'] as const)('records the B7 exercise when the driver chooses to %s',async choice=>{
  const record=newRecording(85,cycleCrossingId)
  let car=startCycleCrossingPractice(record.seed)
  expect(startRecording(record)).toEqual(car)
  while (car.outcome==='driving' && car.tick<90*HZ) {
    const brake=choice==='wait' && car.z<freeCycleCrossing.z+14 && car.cyclist!.x<6
    const input={...neutral,brake,gas:!brake && (choice==='accelerate' || car.speed<5)}
    record.inputs.push(input)
    car=stepFreeDrive(car,input)
  }
  expect(car.outcome).toBe(choice==='maintain pace' ? 'collision' : 'finished')
  const report=assess(car,'en')
  if (choice==='wait') {
    expect(car.events).toEqual([])
    expect(report.scores.some(s=>s.strength?.includes('room to cross Keskuskatu'))).toBe(true)
  } else {
    expect(car.events.some(e=>e.rule===(choice==='maintain pace' ? 'cycleContact' : 'cycleYield'))).toBe(true)
    expect(report.events).toContainEqual(expect.objectContaining({section:'8 § ja liite 3.2, B7',practiceId:cycleCrossingId}))
  }
  expect((await playRecording(packReplay(record))).state).toEqual(car)
})

it('requires the assigned route and the matching replay header',()=>{
  const car=startCycleCrossingPractice(85)
  expect(stepFreeDrive(car,{...neutral,cabin:'finish'}).outcome).toBe('driving')
  expect(stepFreeDrive({...car,x:-0.1},neutral).outcome).toBe('off-route')
  expect(stepFreeDrive({...car,tick:90*HZ-1},neutral).outcome).toBe('timeout')
  expect(scenarioIds()).toContain(cycleCrossingId)
  const record=newRecording(85,cycleCrossingId)
  expect(record.version).toBe(33)
  expect(startRecording({...record,version:31})).not.toHaveProperty('cyclePass')
  for(const header of [{version:30},{scenarioId:freeDriveId},{freeDestination:'library'},{trafficDensity:'busy'},{entryKmh:30},{assists:{}},{authored:{}}])
    expect(()=>startRecording({...record,...header})).toThrow()
})
