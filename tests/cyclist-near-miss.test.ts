import { beforeAll, expect, it } from 'vitest'
import { cycleCrossingId, unsignedCycleId } from '../src/content/cycle-crossing-practice'
import { freeCycleCrossing, freeCyclePassText, freeDriveId } from '../src/content/free-driving'
import { eventsFor } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { trackClosePass } from '../src/sim/close-pass'
import { startFreeDrive, type FreeDriveState } from '../src/sim/free-driving'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { cycleCrossingGuide } from '../src/view/cycle-crossing-guide'

beforeAll(prepareCollisions)

function driveInput(id:string,t:number):Input {
  if (id===cycleCrossingId) return {...neutral,gas:t>=11}
  if (id===unsignedCycleId) {
    const brake=t>=120 && t<269
    return {...neutral,brake,gas:!brake && (t>=269 || t%100<15)}
  }
  const step=t+1
  return {...neutral,gas:step<=1810 ? step>240 && step<1190 && (step<445 || step%100<18) : step<1944 || step%100<18,
    brake:step>=1190 && step<=1810,...(step===2460 && {cabin:'finish'})}
}

it.each([[freeDriveId,30,2331],[cycleCrossingId,31,191],[unsignedCycleId,32,430]] as const)(
  'measures the closest frame in %s and preserves its version %i replay',async(id,legacyVersion,tick)=>{
    const record=newRecording(85,id,id===freeDriveId ? 'busy' : undefined)
    record.inputs=Array.from({length:id===freeDriveId ? 2460 : 600},(_,t)=>driveInput(id,t))
    const frames=reconstruct(record) as FreeDriveState[], end=frames.at(-1)!
    record.inputs.length=end.tick
    expect(end.outcome).toBe('finished')
    const passes=end.events.filter(e=>e.rule==='cycleNearMiss')
    expect(passes).toHaveLength(1)
    const car=frames[tick],rider=car.cyclist!
    const pass=passes[0]
    expect(pass).toMatchObject({tick,street:'Keskuskatu',position:{x:car.x,z:car.z}})
    // On these straight approaches the bicycle is perpendicular to the vehicle.
    const expectedGap=(f:FreeDriveState)=>Math.hypot(Math.max(0,Math.abs(f.x-f.cyclist!.x)-1.8),Math.max(0,Math.abs(f.z-freeCycleCrossing.z)-2.52))
    expect(pass.closePass.gap).toBeCloseTo(expectedGap(car),4)
    expect(pass.closePass.gap).toBeCloseTo(Math.min(...frames.map(expectedGap)),4)
    expect(pass.closePass.speedKmh).toBeCloseTo(car.speed*3.6)
    for (const language of ['fi','sv','en'] as const) {
      const row=eventsFor(end,language).find(e=>e.title.startsWith(freeCyclePassText[language].title))
      expect(row).toMatchObject({tick,severity:'vaaratilanne',practiceId:id===unsignedCycleId ? id : cycleCrossingId})
      expect(row?.tip).toContain(Math.round(pass.closePass.gap*100)+' cm')
      expect(row?.tip).toContain(Math.round(pass.closePass.speedKmh)+' km/h')
    }
    const packed=packReplay(record)
    expect((await playRecording(packed,tick)).state).toMatchObject({tick,cyclist:rider,x:car.x,z:car.z})
    expect((await playRecording(packed)).state).toEqual(end)
    const oldFrames=reconstruct({...record,version:legacyVersion})
    const legacy=oldFrames.at(-1) as FreeDriveState
    expect(legacy.events).toEqual(end.events.filter(e=>e.rule!=='cycleNearMiss'))
    expect(legacy.cyclist).toEqual(end.cyclist)
    expect(legacy).not.toHaveProperty('cyclePass')
    const oldGuide=cycleCrossingGuide(oldFrames,'en',record.inputs)
    const guide=cycleCrossingGuide(frames,'en',record.inputs)
    if(id===freeDriveId) {
      expect(oldGuide).toBeUndefined()
      expect(guide).toBeUndefined()
    } else {
      expect(guide!.checks).toEqual([expect.objectContaining({key:'look',missing:'No check'})])
      expect(oldGuide!.observations).toEqual(guide!.observations)
      expect(oldGuide!.timeline).toEqual(guide!.timeline.filter(m=>m.key!=='cycleNearMiss-'+tick))
    }
  })

it('distinguishes low speed, contact, and ending while approaching or separating',()=>{
  const rider={x:0,z:0,heading:Math.PI/2}
  const car={...startFreeDrive(0),x:2,z:0,speed:5}
  const closest=trackClosePass(null,car,rider,'bicycle','Keskuskatu',1,false).active!
  const finish=(x:number,speed=5)=>trackClosePass({...closest,closePass:{...closest.closePass,speedKmh:speed*3.6}},{...car,x,speed},rider,'bicycle','Keskuskatu',2,true)
  expect(finish(1.7)).toEqual({})
  expect(finish(1.99)).toEqual({})
  expect(finish(2.05).completed).toEqual(closest)
  expect(finish(4,4)).toEqual({})
})
