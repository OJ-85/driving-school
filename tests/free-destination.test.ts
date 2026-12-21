import {beforeAll,expect,it} from 'vitest'
import {freeDriveId} from '../src/content/free-driving'
import {cycleCrossingId} from '../src/content/cycle-crossing-practice'
import {savedReplayTicks} from '../src/learning/drive-sync'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {changeFreeDestination,freeNavigation,startFreeDrive,stepFreeDrive} from '../src/sim/free-driving'
import {driveScenario,playRecording} from '../src/sim/headless'
import {newRecording,reconstruct,retryBeforeEvent} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it('keeps position, traffic, grades and the original destination while replaying navigation choices at their ticks',async()=>{
  const {replay,report}=await driveScenario(freeDriveId,85,420,({tick})=>({
    gas:true,navigate:tick===49?'park':tick===119?'none':tick===349?'market':undefined,
  }),true,'busy')
  const saved=JSON.parse(JSON.stringify(replay!))
  expect(saved).toMatchObject({freeDestination:'library',version:84,trafficDensity:'busy'})
  for(const version of [66,83]) {
    const previous={...saved,version}
    expect(savedReplayTicks(previous)).toBe(420)
    expect((await playRecording(previous)).state).toMatchObject({destination:3,tick:420})
  }
  expect(savedReplayTicks(saved)).toBe(420)
  const record=unpackReplay(saved)
  const frames=reconstruct(record)
  for(const [tick,destination] of [[0,1],[49,1],[50,2],[119,2],[120,0],[349,0],[350,3]]) {
    expect(frames[tick]).toMatchObject({tick,destination})
    expect((await playRecording(saved,tick)).state).toEqual(frames[tick])
  }
  expect(retryBeforeEvent(record,360).state).toEqual(frames[120])
  const original=await driveScenario(freeDriveId,85,420,()=>({gas:true}),false,'busy')
  expect(report.state).toEqual({...original.report.state,destination:3})
  expect(report.assessment).toEqual(original.report.assessment)
  expect(report.state).toEqual(frames.at(-1))
})

it('allows a new leg after arrival, switching off guidance and selecting a place already in reach',()=>{
  const arrived=stepFreeDrive({...startFreeDrive(2),x:88,z:-87},neutral)
  expect(arrived.arrived).toBe(true)
  expect(changeFreeDestination(arrived,'park')).toBe(arrived)
  const next=stepFreeDrive(arrived,{...neutral,navigate:'library'})
  expect(next).toMatchObject({destination:1,arrived:false,tick:2})
  expect(freeNavigation(next)?.action).not.toBe('arrived')
  const off=stepFreeDrive(next,{...neutral,navigate:'none'})
  expect(freeNavigation(off)).toBeUndefined()
  expect(stepFreeDrive(off,{...neutral,navigate:'park'})).toMatchObject({destination:2,arrived:true})
})

it('rejects invalid destinations, changes on legacy recordings and changes outside free driving',async()=>{
  const record=newRecording(85,freeDriveId)
  record.inputs.push(neutral)
  for(const version of [21,33,64] as const) {
    const legacy={...record,version}
    expect(savedReplayTicks(packReplay(legacy))).toBe(1)
    expect((await playRecording(legacy)).state).toEqual(reconstruct(legacy)[1])
    legacy.inputs=[{...neutral,navigate:'park'}]
    expect(()=>reconstruct(legacy)).toThrow()
    expect(savedReplayTicks(packReplay(legacy))).toBeUndefined()
    await expect(playRecording(legacy,0)).rejects.toThrow()
  }
  for(const id of [cycleCrossingId,'koivula-yield']) {
    const other=newRecording(85,id)
    other.inputs.push({...neutral,navigate:'market'})
    expect(()=>reconstruct(other)).toThrow()
    expect(savedReplayTicks(packReplay(other))).toBeUndefined()
    await expect(driveScenario(id,85,1,()=>({navigate:'market'}),false)).rejects.toThrow()
  }
  for(const navigate of ['school',null,2,false]) {
    const invalid=JSON.parse(JSON.stringify({...packReplay(record),runs:[{input:{...neutral,navigate},ticks:1}]}))
    expect(savedReplayTicks(invalid)).toBeUndefined()
    await expect(playRecording(invalid)).rejects.toThrow()
  }
})
