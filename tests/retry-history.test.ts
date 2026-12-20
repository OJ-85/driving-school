import {beforeAll,expect,it} from 'vitest'
import {freeDriveId} from '../src/content/free-driving'
import {validSharedDrive} from '../src/learning/drive-sync'
import {attemptEvents,driveReport,packReplay,progressByArea,unpackReplay} from '../src/learning/history'
import {readSnapshot,snapshotFragment} from '../src/learning/instructor-snapshot'
import {recurringObservations} from '../src/learning/lesson-evidence'
import {practiceStatistic} from '../src/learning/practice-statistics'
import {summarizeProgress} from '../src/learning/share-progress'
import {prepareCollisions} from '../src/sim/collisions'
import {reconstruct,retryBeforeEvent} from '../src/sim/replay'
import {HZ} from '../src/sim/vehicle'
import {freeRoute,torikatu} from './free-route'

beforeAll(prepareCollisions)

function retry(correct:boolean) {
  const drive=freeRoute('right',1800,(t,s)=>({check:undefined,signal:undefined,...(t>=1000 && {gas:s.speed<5})}))
  const original=driveReport(drive.state,freeDriveId,'Koivula')
  const before=packReplay(drive.record)
  const stop=drive.state.events.find(e=>e.rule==='stop')!.tick
  const {record,state}=retryBeforeEvent(unpackReplay(before),stop)
  expect(state.tick).toBe(stop-4*HZ)
  const continuation=correct ? torikatu('right',1695).record : drive.record
  record.inputs.push(...continuation.inputs.slice(state.tick))
  const replay=packReplay(record)
  const end=reconstruct(unpackReplay(replay)).at(-1)!
  const report=driveReport(end,freeDriveId,'Koivula',undefined,state.tick)
  report.endedAt=original.endedAt+1
  expect(packReplay(drive.record)).toEqual(before)
  return {original,report,replay}
}

it('keeps earlier mistakes seekable without duplicating them in progress or instructor evidence',()=>{
  const {original,report,replay}=retry(true)
  expect(report.retryFromTick).toBe(1491)
  expect(report.assessment.events.map(e=>e.tick)).toEqual([792,792,861])
  expect(original.assessment.events.map(e=>e.tick)).toEqual([792,792,861,1731])
  expect(attemptEvents(report)).toEqual([])
  expect(practiceStatistic(report).result).toBe('finished')
  const rows=[report,original]
  expect(recurringObservations(rows)).toEqual([])
  expect(progressByArea(rows).trends.flatMap(t=>t.samples).filter(s=>s.grade<5).every(s=>s.report===original)).toBe(true)
  const snapshot=readSnapshot(snapshotFragment(summarizeProgress(rows,123)!))!
  expect(snapshot.observations).toEqual([])
  expect(snapshot.recent?.map(r=>[r.retry,r.faults])).toEqual([[true,0],[undefined,4]])
  expect(snapshot.recent![0]).not.toHaveProperty('retryFromTick')
  expect(readSnapshot(snapshotFragment({...snapshot,recent:[{...snapshot.recent![0],retry:'yes' as unknown as true}]}))).toBeUndefined()
  expect(validSharedDrive(JSON.parse(JSON.stringify({report,replay})))).toBe(true)
  for(const retryFromTick of [-1,1.5,report.ticks,report.ticks+1,'1']) {
    expect(validSharedDrive({report:{...report,retryFromTick},replay})).toBe(false)
  }
})

it('counts repeating the STOP mistake, using the new event and its translated title',()=>{
  const {original,report}=retry(false)
  const rows=[report,original],event=report.assessment.events.at(-1)!
  expect(attemptEvents(report)).toEqual([event])
  expect(practiceStatistic(report)).toMatchObject({result:'mistake',area:event.area})
  const repeated=recurringObservations(rows)
  expect(repeated).toEqual([{event,reportId:report.id,count:2}])
  expect(repeated[0].event).toBe(event)
  const snapshot=summarizeProgress(rows,123)!
  expect(snapshot.observations[0].titles?.en).toContain('Stop line')
  expect(snapshot.recent?.map(r=>r.faults)).toEqual([1,4])
  expect(snapshot.grades).toContainEqual([2,2])
})

it('uses an inclusive checkpoint and keeps tied mistakes made after taking control',()=>{
  const {report}=retry(true)
  const [first,second]=report.assessment.events
  const tied={...second,tick:report.retryFromTick!+1,practiceId:'koivula-stop'}
  report.assessment.events.push({...first,tick:report.retryFromTick!},tied)
  expect(attemptEvents(report)).toEqual([tied])
  const trend=progressByArea([report]).trends.find(t=>t.area===tied.area)!
  expect(trend.samples).toMatchObject([{grade:3}])
  expect(trend.practiceEvent).toBe(tied)
  expect(attemptEvents({...report,retryFromTick:0})).toEqual(report.assessment.events)
})
