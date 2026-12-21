import {beforeAll,expect,it} from 'vitest'
import {freeDriveId} from '../src/content/free-driving'
import {validSharedDrive} from '../src/learning/drive-sync'
import {attemptEvents,driveReport,packReplay,progressByArea,unpackReplay} from '../src/learning/history'
import {readSnapshot,snapshotFragment} from '../src/learning/instructor-snapshot'
import {recurringObservations} from '../src/learning/lesson-evidence'
import {practiceStatistic} from '../src/learning/practice-statistics'
import {assess} from '../src/learning/assessment'
import {retryTurnStart} from '../src/learning/turn-retry'
import {summarizeProgress} from '../src/learning/share-progress'
import {prepareCollisions} from '../src/sim/collisions'
import {reconstruct,retryBeforeEvent} from '../src/sim/replay'
import {ReplayFrames} from '../src/sim/replay-frames'
import {HZ} from '../src/sim/vehicle'
import {freeRoute,torikatu} from './free-route'
import {retryGrades} from './retry-grades'

beforeAll(prepareCollisions)

it.each([23,66,83,84] as const)('hands back a slow Koivula turn before steering, including recording version %i',version=>{
  // Brake in the bend, wait, then finish the turn. Four seconds before the exit
  // the missed signal is already locked in and cannot be fixed by the learner.
  const drive=freeRoute('right',1400,(t,s)=>({signal:undefined,
    ...(t>=805 && {steer:s.heading<1.46 ? 1 : 0,brake:t<1120,gas:t>=1120}),
  }))
  const saved=packReplay({...drive.record,version})
  const source=unpackReplay(saved)
  const frames=reconstruct(source),end=frames.at(-1)!
  const playback=ReplayFrames.fromFrames(source,frames)
  expect(end).toMatchObject({outcome:'finished',events:[{tick:1238,rule:'signal',signalFault:'missing'}]})
  expect(frames[998]).toMatchObject({turnSignals:{turn:{fault:'missing'}}})
  for(const lang of ['fi','sv','en'] as const) {
    const [entry]=assess(end,lang).events
    expect(retryTurnStart(source,end,entry,lang,playback)).toBe(792)
    expect(retryTurnStart(source,end,{...entry,title:'Other saved finding'},lang)).toBeUndefined()
  }
  const [event]=assess(end,'en').events
  const retry=retryBeforeEvent(source,retryTurnStart(source,end,event,'en') ?? event.tick)
  expect(retry.state.tick).toBe(552)
  expect(retry.state).toEqual(frames[552])
  retry.record.inputs.push(...source.inputs.slice(552).map((input,i)=>i===700-552-1 ? {...input,signal:'right' as const} : input))
  const fixed=reconstruct(unpackReplay(packReplay(retry.record))).at(-1)!
  expect(fixed).toMatchObject({outcome:'finished',events:[],x:end.x,z:end.z})
  expect(packReplay(source)).toEqual(saved)
})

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

it.each(['none','mirror','both'] as const)('grades the part driven after the STOP mistake with %s checks',async checks=>{
  const {original,report,replay}=await retryGrades(checks)
  expect(validSharedDrive({report,replay})).toBe(true)
  expect(report.retryFromTick).toBe(1897)
  const stored=JSON.stringify(report)
  const saved=JSON.parse(stored) as typeof report
  const [stop,turn]=saved.assessment.events
  expect(saved.assessment.weakest).toMatchObject({grade:2,practiceId:'koivula-stop',worst:{tick:1743}})
  const trend=progressByArea([saved,original]).weakest
  const summary=summarizeProgress([saved,original],123)!
  const grades=checks==='both' ? [2] : [2,3]
  expect(trend.samples.map(s=>s.grade)).toEqual(grades)
  expect(summary.grades[2]).toEqual(grades)
  expect(summary.recent![0].faults).toBe(checks==='both'?0:checks==='mirror'?1:2)
  expect(summary.observations.some(note=>note.title===stop.title)).toBe(false)
  if(checks==='both'){
    expect(turn).toBeUndefined()
    expect(trend.practiceReport).toBe(original)
    expect(progressByArea([saved]).weakest).toBeUndefined()
  }else{
    expect(turn.tick).toBe(2137)
    expect(turn.title).toMatch(checks==='mirror' ? /katve/ : /sivupeili/)
    expect(trend.practiceEvent).toBe(turn)
    expect(trend.practiceId).toBe('koivula-cycle-turn')
    expect(trend.practiceReport).toBe(saved)
    expect(trend.average).toBe(2.5)
    expect(summary.observations[0].title).toBe(turn.title)
    const older=structuredClone(saved)
    delete older.assessment.events[1].practiceId
    expect(progressByArea([older]).trends[2].practiceId).toBeUndefined()
  }
  expect(JSON.stringify(saved)).toBe(stored)
})

it('uses the worst fresh finding even when a milder one came first',async()=>{
  const {report}=await retryGrades()
  const [stop,turn]=report.assessment.events
  const note={...turn,tick:report.retryFromTick!+1,severity:'huomio' as const,practiceId:'earlier'}
  report.assessment.events=[stop,note,turn]
  const trend=progressByArea([report]).weakest
  expect(trend.samples.map(sample=>sample.grade)).toEqual([3])
  expect(trend.practiceEvent).toBe(turn)
  expect(trend.practiceId).toBe(turn.practiceId)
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
