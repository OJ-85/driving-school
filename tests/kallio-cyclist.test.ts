import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions, riderFootprints } from '../src/sim/collisions'
import { onCarriageway, plannedKallioId, plannedRoute, routePoint } from '../src/content/kallio-route-drive'
import { advanceKallioCyclist, cyclistPathEnd, cyclistStopAt, kallioRiderPose } from '../src/sim/kallio-cyclist'
import { startKallio, type KallioState } from '../src/sim/kallio'
import { bodyPoint, HZ } from '../src/sim/vehicle'
import { newRecording, reconstruct } from '../src/sim/replay'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { assess } from '../src/learning/assessment'
import { debugTraffic } from '../src/view/debug-traffic'
import { controllerDrive } from './kallio-controller'
import { kallioGuide } from '../src/view/kallio-guide'

beforeAll(prepareCollisions)
const ends={from:'1525997464',to:'1525997444'}
async function drive(releaseCyclistAt?:number,speed?:number) {
  const {state,frames}=await controllerDrive(ends,{releaseCyclistAt,speed})
  const record={...newRecording(85,plannedKallioId),kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)}
  return {state,record,packed:packReplay(record)}
}

it.each([false,true])('waits outside the carriageway and crosses after the pedestrian (driver holds back %s)',async holds=>{
  const {state,record}=await drive(holds ? cyclistPathEnd : undefined)
  expect(state).toMatchObject({outcome:'finished',events:[],cyclist:{committed:true,at:cyclistPathEnd,speed:0}})
  const frames=reconstruct(record) as KallioState[]
  const waiting=frames.find(s=>s.cyclist?.at===cyclistStopAt && s.cyclist.speed===0)!
  const intent=debugTraffic(waiting).find(actor=>actor.name==='Agricolankadun pyöräilijä')!
  expect(intent).toMatchObject({waiting:true,path:[],position:kallioRiderPose(cyclistStopAt)})
  const {x,y}=riderFootprints.bicycle
  for (const w of [-x,x]) for (const l of [-y,y]) expect(onCarriageway(bodyPoint(kallioRiderPose(cyclistStopAt),w,l))).toBe(false)
  const entered=frames.find(s=>s.cyclist?.committed)!
  const guide=kallioGuide(frames,'fi',record.inputs)!
  expect(guide.timeline.find(m=>m.key==='cycle-wait')?.tick).toBe(waiting.tick)
  expect(guide.timeline.find(m=>m.key==='cycle-go')?.tick).toBe(entered.tick)
  expect(guide.describe(entered).reading).toContain('Pyöräilijä · Väli')
  expect(kallioGuide(reconstruct({...record,version:49}),'fi',record.inputs)!.timeline.some(m=>m.key.startsWith('cycle-'))).toBe(false)
  const pedestrian=entered.pedestrians!.find(p=>p.site.id===1525997449)!
  expect(pedestrian.walker.x).toBe(-4.3)
  if (holds) expect(entered.cyclist!.stoppedCarTicks).toBeGreaterThanOrEqual(2*HZ)
  else expect(entered.along).toBeGreaterThan(pedestrian.site.at+6)
  const moving=frames.find(s=>s.cyclist!.at>0 && s.cyclist!.at<cyclistStopAt)!
  const rider=debugTraffic(moving).find(actor=>actor.name==='Agricolankadun pyöräilijä')!
  expect(rider.path.at(-1)).toEqual(kallioRiderPose(moving.cyclist!.at+2*moving.cyclist!.speed))
})

it('replays bicycle impact at its recorded frame and restores the previous pedestrian-only version',async()=>{
  const {state,packed}=await drive(cyclistStopAt+0.03)
  expect(state).toMatchObject({outcome:'collision',tick:1710,eventTick:1710,events:[{tick:1710,rule:'cycleContact',crossingId:1525997449}]})
  expect((await playRecording(packed,1709)).state.outcome).toBe('driving')
  expect((await playRecording(packed)).state).toEqual(state)
  const old=await playRecording({...packed,version:49})
  expect(old.state).toMatchObject({world:'kallio',outcome:'driving'})
  expect(old.state).not.toHaveProperty('cyclist')
  expect(startKallio(ends,100).cyclist!.cruise).not.toBe(state.cyclist!.cruise)
  for (const lang of ['fi','sv','en'] as const) {
    const [event]=assess(state,lang).events
    expect(event).toMatchObject({severity:'vaaratilanne',section:'4 §',tick:1710,practiceId:plannedKallioId,lawCheckedOn:'2026-12-19'})
    expect(event.title).toContain(lang==='sv' ? 'Agricolagatan' : 'Agricolankatu')
  }
})

it('holds the bicycle at the verge when the car reverses toward the crossing',()=>{
  const route=plannedRoute(ends),site=route.cyclingSite!,along=site.at+12
  const start=startKallio(ends)
  const waiting={...start.cyclist!,at:cyclistStopAt}
  const car={...start,...routePoint(route,along,1.75)}
  expect(advanceKallioCyclist(waiting,site,{...car,speed:-2},along,-4.3)).toMatchObject({committed:false,speed:0})
  expect(advanceKallioCyclist(waiting,site,{...car,speed:2},along,-4.3)).toMatchObject({committed:true})
})

it('records the closest bicycle pass with speed and clearance before the two road users separate',async()=>{
  const {state,packed,record}=await drive(cyclistStopAt+0.1,6.5)
  expect(state.outcome).toBe('finished')
  expect(state.events).toHaveLength(1)
  const [event]=state.events
  expect(event).toMatchObject({rule:'cycleNearMiss',tick:1605,crossingId:1525997449})
  expect(event.closePass!.gap).toBeCloseTo(0.069,2)
  const closest=(await playRecording(packed,event.tick)).state as KallioState
  expect(closest.cyclist!.pass).toMatchObject({tick:event.tick,closePass:event.closePass})
  const guide=kallioGuide(reconstruct(record),'en',record.inputs)!
  expect(guide.timeline.find(m=>m.key.startsWith('closest-'))).toMatchObject({tick:1605,label:expect.stringContaining('7 cm')})
  expect(guide.describe(closest).reading).toContain('Cyclist · Gap 7 cm')
  expect(closest.speed*3.6).toBeCloseTo(event.closePass!.speedKmh)
  expect(assess(state,'en').events[0].tip).toContain('7 cm')
})
