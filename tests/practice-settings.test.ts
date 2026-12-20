import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { advanceSession, newRecording, startRecording, type Recording } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { driveReport, packReplay, progressByArea } from '../src/learning/history'
import { practiceSettings } from '../src/learning/practice-settings'
import { validSharedDrive } from '../src/learning/drive-sync'
import { readDriveBackup } from '../src/learning/drive-backup'

beforeAll(prepareCollisions)
const ice = 'course-braking-ice'
const assists = 'course-driver-assists'
const junction = 'koivula-rain-yield'
const leaveTrack = {...neutral,gas:true,steer:1}

function drive(record: Recording, input: Input) {
  let state = startRecording(record)
  while (state.outcome === 'driving' && state.tick < 1500) {
    record.inputs.push(input)
    state = advanceSession(state,input,record.version)
  }
  return {report:driveReport(state,record.scenarioId,'Exercise'),replay:packReplay(record)}
}

it('uses the latest error in the trend even after a clean stop at a different speed',()=>{
  const early = drive(newRecording(1,ice,undefined,30),leaveTrack).report
  const error = drive(newRecording(2,ice,undefined,50),leaveTrack).report
  const clean = drive(newRecording(3,ice,undefined,20),{...neutral,brake:true}).report
  expect(error.outcome).toBe('collision')
  expect(error.braking).toBeUndefined()
  expect(clean.braking?.entryKmh).toBe(20)
  const {weakest} = progressByArea([{...error,endedAt:2},{...clean,endedAt:3},{...early,endedAt:1}])
  expect(weakest?.practiceId).toBe(ice)
  expect(weakest?.practiceReport?.id).toBe(error.id)
  expect(weakest?.practiceEvent).toBe(error.assessment.events.find(e=>e.area===weakest.area))
  expect(practiceSettings(ice,weakest?.practiceReport)).toEqual({entryKmh:50})
})

it('matches the actual feedback row after export even with another finding at the same tick',()=>{
  const {report}=drive(newRecording(2,ice,undefined,50),leaveTrack)
  const restored: typeof report=JSON.parse(JSON.stringify(report))
  const finding=restored.assessment.events[0]
  restored.assessment.events.unshift({...finding,title:'Other finding'})
  expect(progressByArea([restored]).weakest?.practiceEvent).toBe(finding)
  restored.assessment.events.splice(1)
  expect(progressByArea([restored]).weakest?.practiceEvent).toBeUndefined()
  expect(progressByArea([restored]).weakest?.practiceId).toBe(ice)
})

it('validates recorded setups during sync and backup recovery and accepts legacy reports',()=>{
  for (const [reportField,run,wrong] of [
    ['brakingEntryKmh',newRecording(12,ice,undefined,50),20],
    ['assists',newRecording(12,assists,undefined,undefined,{abs:false,esc:true}),{abs:true,esc:true}],
    ['junctionTraffic',newRecording(12,junction,'busy'),'quiet'],
  ] as const) {
    const {report,replay} = drive(run,leaveTrack)
    const older = {...report,[reportField]:undefined}
    const changed = {...report,[reportField]:wrong}
    expect(validSharedDrive({report,replay})).toBe(true)
    expect(validSharedDrive({report:older,replay})).toBe(true)
    expect(validSharedDrive({report:changed,replay})).toBe(false)
    expect(practiceSettings(report.scenarioId,older)).toBeUndefined()
    expect(practiceSettings(report.scenarioId,older,replay)).toEqual(practiceSettings(report.scenarioId,report))
    const file = {format:'ajovuoro',version:1,progress:{
      'drive-reports':[{key:report.id,value:older}],
      'drive-replays':[{key:report.id,value:replay}],
    }}
    expect(readDriveBackup(file,report)).toEqual(replay)
    expect(readDriveBackup(file,changed)).toBeUndefined()
  }
})

it('never carries settings into a different exercise or takes them from a different replay',()=>{
  const {report,replay} = drive(newRecording(3,ice,undefined,50),leaveTrack)
  expect(practiceSettings('course-braking-dry',report,replay)).toEqual({entryKmh:30})
  expect(practiceSettings(assists,report)).toEqual({assists:{abs:true,esc:true}})
  expect(practiceSettings(junction,report)).toEqual({traffic:'scripted'})
  expect(practiceSettings('course-inspection',report)).toEqual({})
  expect(practiceSettings(ice,{...report,brakingEntryKmh:undefined},{...replay,scenarioId:'course-braking-dry'})).toBeUndefined()
})
