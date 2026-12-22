import {beforeAll,expect,it} from 'vitest'
import {backupDrives,readDriveBackup} from '../src/learning/drive-backup'
import {validSharedDrive} from '../src/learning/drive-sync'
import {driveClip} from '../src/learning/hazard-catalog'
import {clipRecording,hazardClips} from '../src/learning/hazard-clips'
import {driveReport,packReplay} from '../src/learning/history'
import {readSnapshot,snapshotFragment} from '../src/learning/instructor-snapshot'
import {summarizeProgress} from '../src/learning/share-progress'
import {prepareCollisions} from '../src/sim/collisions'
import {advanceSession,takeControlAt} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'

beforeAll(prepareCollisions)

const bus=hazardClips.find(clip=>clip.id==='torikatu-pysakilta')!

function drive(start:number) {
  const attempt=takeControlAt(clipRecording(bus),start)
  const {record}=attempt
  let {state}=attempt
  const input={...neutral,gas:true}
  while(state.outcome==='driving' && state.tick<900){
    state=advanceSession(state,input,record.version)
    record.inputs.push(input)
  }
  const report=driveReport(state,bus.scenarioId,bus.title,undefined,start||-1)
  report.clipId=bus.id
  return {report,replay:packReplay(record)}
}

it('links only the matching scenario and control point for every hazard clip',()=>{
  for(const clip of hazardClips){
    const row={clipId:clip.id,scenarioId:clip.scenarioId}
    expect(driveClip(row)).toBe(clip)
    expect(driveClip({...row,retryFromTick:clip.start||undefined})).toBe(clip)
    expect(driveClip({...row,retryFromTick:0})).toBeUndefined()
    expect(driveClip({...row,retryFromTick:clip.start+1})).toBeUndefined()
    expect(driveClip({...row,scenarioId:'unrelated'})).toBeUndefined()
  }
})

it.each([0,bus.start])('validates a saved clip drive from tick %i without guessing the source of older drives',start=>{
  const {report,replay}=drive(start)
  expect(validSharedDrive({report,replay})).toBe(true)
  const reports=[{key:report.id,value:report}], replays=[{key:report.id,value:replay}]
  const file={format:'ajovuoro',version:1,progress:{'drive-reports':reports,'drive-replays':replays}}
  expect(backupDrives(reports,replays).get(report.id)).toEqual({report,replay})
  expect(backupDrives(reports,[]).get(report.id)?.report.clipId).toBe(bus.id)
  expect(readDriveBackup(file,report)).toEqual(replay)
  const legacy={...report,clipId:undefined}
  expect(validSharedDrive({report:legacy,replay})).toBe(true)
  expect(driveClip(legacy)).toBeUndefined()
  expect(readDriveBackup(file,legacy)).toBeUndefined()
  for(const patch of [{clipId:'unknown'},{clipId:null},{lesson:1},{dailyDay:10},{retryFromTick:1}])
    expect(validSharedDrive({report:{...report,...patch},replay})).toBe(false)
  for(const patch of [{seed:bus.seed+1},{version:bus.version-1},{trafficDensity:'busy'}])
    expect(validSharedDrive({report,replay:{...replay,...patch}})).toBe(false)
})

it('shares only whether the drive was partial, without a clip identifier or takeover time',()=>{
  const {report}=drive(bus.start)
  const snapshot=summarizeProgress([report],123)!
  const row=readSnapshot(snapshotFragment(snapshot))!.recent![0]
  expect(row.partial).toBe(true)
  for(const key of ['clipId','retryFromTick','retry']) expect(row).not.toHaveProperty(key)
  expect(summarizeProgress([drive(0).report],123)!.recent![0]).not.toHaveProperty('partial')
  for(const patch of [{partial:'yes' as unknown as true},{retry:true as const}])
    expect(readSnapshot(snapshotFragment({...snapshot,recent:[{...row,...patch}]}))).toBeUndefined()
})
