import {beforeAll,expect,it} from 'vitest'
import {cycleCrossingId,unsignedCycleId} from '../src/content/cycle-crossing-practice'
import {freeDriveId,freeLanes,freeLimitAt,freeSpeedEvidence} from '../src/content/free-driving'
import {eventsFor} from '../src/learning/assessment'
import {prepareCollisions} from '../src/sim/collisions'
import {startFreeDrive,stepFreeDrive,type FreeDriveState} from '../src/sim/free-driving'
import {newRecording,startRecording} from '../src/sim/replay'
import {signposted} from '../src/sim/signposted'
import {bodyPoint,HZ,neutral,type Input} from '../src/sim/vehicle'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)

function drive(id:string,control:(tick:number,s:FreeDriveState)=>Partial<Input>) {
  const record=newRecording(85,id)
  if(id===freeDriveId) record.freeDestination='none'
  let state=startRecording(record) as FreeDriveState
  while(state.outcome==='driving') {
    const input={...neutral,...control(state.tick+1,state)}
    record.inputs.push(input)
    state=stepFreeDrive(state,input)
  }
  return {record,state}
}

type Drive=ReturnType<typeof drive>
function compare(clean:Drive,bad:Drive,limit:number,street:string) {
  const section='8 § ja liite 3.3, C32'
  const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,bad,'speed',{...signposted.rules.speed,section},3)
  expect(bad.state.outcome).toBe('finished')
  expect(Math.max(...cleanFrames.map(f=>f.speeding))).toBe(HZ-1)
  const frame=faultFrames[feedback.tick]
  expect(bad.state.events[0]).toMatchObject({street,limit,speedKmh:frame.speed*3.6})
  expect(faultFrames[frame.tick-HZ].speeding).toBe(0)
  for(const [index,f] of faultFrames.slice(frame.tick-HZ+1,frame.tick+1).entries()) {
    expect(f.speeding).toBe(index+1)
    expect(f.speed).toBeGreaterThan(limit/3.6)
    expect(freeLimitAt(f.lane,bodyPoint(f,0,-2.2))).toBe(limit)
  }
  for(const language of ['fi','sv','en'] as const) {
    const [row]=eventsFor(bad.state,language)
    expect(row).toMatchObject({tick:frame.tick,practiceId:signposted.scenarios.koskela.id,section})
    expect(row.title).toContain(street+' · '+limit+' km/h')
    const excess=frame.speed*3.6-limit
    expect(row.tip).toContain(freeSpeedEvidence[language](limit,excess<1 ? '< 1' : excess.toLocaleString(language,{maximumFractionDigits:1})))
  }
  return {cleanFrames,faultFrames}
}

it('Keskuskatu · checks sustained excess on the first straight',()=>{
  const approach=(brake:number)=>drive(freeDriveId,(t,s)=>t>365 ? {cabin:'finish'} :
    {gas:t<290,brake:t>=brake && s.speed>6})
  compare(approach(291),approach(292),30,'Keskuskatu')
})

it('Torikatu · grades the higher posted limit after turning right',()=>{
  const approach=(release:number)=>drive(freeDriveId,(t,s)=>{
    if(t>1250) return {cabin:'finish'}
    if(t>=900) return {gas:t<release,brake:t>=release && s.speed>7}
    return {gas:t<150 || t%100<18,steer:t>=776 && t<859 ? 1 : 0,signal:t===700 ? 'right' : undefined,
      check:t===690 ? 'mirror-right' : t===695 ? 'shoulder-right' : undefined}
  })
  const {cleanFrames,faultFrames}=compare(approach(1123),approach(1124),40,'Torikatu')
  for(const frames of [cleanFrames,faultFrames]) {
    expect(frames.find(f=>f.speedLimit===40)?.tick).toBe(944)
    expect(frames.some(f=>f.speed>30/3.6 && f.speed<40/3.6 && !f.speeding)).toBe(true)
  }
})

it.each([cycleCrossingId,unsignedCycleId])('%s · counts a full second even at the finish',id=>{
  const approach=(brake:number)=>drive(id,(t,s)=>({
    gas:t<=brake && s.speed<5 || t>380,brake:t>brake && t<=380,look:t===46 ? -1 : 0,
  }))
  const {cleanFrames,faultFrames}=compare(approach(19),approach(18),30,'Keskuskatu')
  expect(cleanFrames.at(-1)!.speeding).toBe(HZ-1)
  expect(faultFrames.at(-1)!.speeding).toBe(HZ)
})

it.each([30,40])('resets the counter exactly at %i km/h without hiding even a tiny excess',limit=>{
  const start=startFreeDrive(0)
  const lane=limit===30 ? start.lane : freeLanes.findIndex(l=>l.street.name==='Torikatu')
  const road=freeLanes[lane]
  const car={...start,lane,speedLimit:limit,speeding:HZ-1,tick:HZ-1,heading:Math.atan2(road.dx,-road.dz),
    x:road.start.x+30*road.dx,z:road.start.z+30*road.dz}
  // Offset the one tick of rolling resistance before sampling speed.
  const at=(speed:number)=>stepFreeDrive({...car,speed:speed+.45/HZ},neutral)
  const exact=limit/3.6
  expect(at(exact)).toMatchObject({speed:exact,speeding:0,events:[]})
  // Both limits lie in [8, 16) m/s, where adjacent doubles are 2^-49 apart.
  const over=at(exact+2**-49)
  expect(over.speeding).toBe(HZ)
  expect(over.events[0]).toMatchObject({rule:'speed',limit,tick:HZ})
})

it('starts a new interval when the front passes each Torikatu sign in either direction',()=>{
  for(const [lane,road] of freeLanes.entries()) {
    if(road.street.name!=='Torikatu') continue
    for(const [at,from,to] of [[16,30,40],[road.length-16,40,30]]) {
      // Start with the bumper 10 cm short and a fault due on the next tick.
      const car={...startFreeDrive(0),lane,speedLimit:from,speeding:HZ-1,tick:HZ-1,speed:12,
        heading:Math.atan2(road.dx,-road.dz),x:road.start.x+(at-2.3)*road.dx,z:road.start.z+(at-2.3)*road.dz}
      expect(freeLimitAt(lane,bodyPoint(car,0,-2.2))).toBe(from)
      const next=stepFreeDrive(car,neutral)
      expect(next).toMatchObject({lane,speedLimit:to,speeding:1,events:[]})
      expect(freeLimitAt(lane,next)).toBe(from)
    }
  }
})
