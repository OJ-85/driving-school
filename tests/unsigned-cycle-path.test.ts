import { beforeAll, expect, it } from 'vitest'
import { cycleCrossingId, unsignedCycleId, unsignedCycleText } from '../src/content/cycle-crossing-practice'
import { freeCycleCrossing as path } from '../src/content/free-driving'
import { assess } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions, riderFootprints } from '../src/sim/collisions'
import { startCycleCrossingPractice, stepFreeDrive } from '../src/sim/free-driving'
import { playRecording } from '../src/sim/headless'
import { newRecording, startRecording } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { debugNetwork } from '../src/view/debug-network'

beforeAll(prepareCollisions)

it.each(['pass','let cross','restart early'] as const)('drives the unsigned cycle path and can replay the decision to %s',async decision=>{
  const record=newRecording(85,unsignedCycleId)
  let car=startCycleCrossingPractice(record.seed,unsignedCycleId)
  expect(startRecording(record)).toEqual(car)
  let waitedAtKerb=false, enteredBeforePass=false
  while(car.outcome==='driving' && car.tick<1200) {
    const brake=decision!=='pass' && car.tick>=120 && car.tick<(decision==='restart early' ? 230 : 450)
    const input:Input={...neutral,brake,gas:!brake && (car.speed<5 || decision==='restart early' && car.tick>=230),look:car.tick===45 ? -1 : 0}
    record.inputs.push(input)
    car=stepFreeDrive(car,input)
    const rider=car.cyclist!
    if (rider.x+riderFootprints.bicycle.y<-path.halfRoad && rider.speed===0) waitedAtKerb=true
    if (rider.x+riderFootprints.bicycle.y>=-path.halfRoad && car.z>path.z) enteredBeforePass=true
  }
  expect(car.outcome).toBe(decision==='restart early' ? 'collision' : 'finished')
  if (decision==='pass') expect(waitedAtKerb).toBe(true)
  expect(enteredBeforePass).toBe(decision!=='pass')
  for(const lang of ['fi','sv','en'] as const) {
    const report=assess(car,lang)
    if (decision==='restart early') expect(report.events).toMatchObject([{section:'4 § ja 24 § 4 mom.',practiceId:unsignedCycleId,tip:unsignedCycleText[lang].priority+' '+unsignedCycleText[lang].tip}])
    else {
      expect(car.events).toEqual([])
      expect(report.scores.map(s=>s.strength)).toContain(unsignedCycleText[lang].strength)
    }
  }
  expect((await playRecording(packReplay(record))).state).toEqual(car)
})

it('leaves the carriageway unmarked and restores each layout from its own recording version',()=>{
  const record=newRecording(85,unsignedCycleId)
  expect(record.version).toBe(33)
  const shapes=debugNetwork(startRecording({...record,version:32}),32)
  expect(shapes.filter(s=>s.kind==='cycleway')).toHaveLength(2)
  expect(shapes.filter(s=>s.kind==='cycleway').every(s=>s.points.every(p=>p.x<=-path.halfRoad) || s.points.every(p=>p.x>=path.halfRoad))).toBe(true)
  expect(shapes.some(s=>s.kind==='junction-sign' && s.code==='B7')).toBe(false)
  expect(shapes.some(s=>s.kind==='mark' && s.points.every(p=>Math.abs(p.z-path.z)<2))).toBe(false)
  const signed=newRecording(85,cycleCrossingId)
  expect(debugNetwork(startRecording({...signed,version:31}),31).filter(s=>s.kind==='junction-sign' && s.code==='B7')).toHaveLength(2)
  for(const invalid of [{...signed,version:32},{...record,version:31},{...record,trafficDensity:'busy'}])
    expect(()=>startRecording(invalid)).toThrow()
})
