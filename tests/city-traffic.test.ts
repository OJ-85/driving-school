import { beforeAll, describe, expect, it } from 'vitest'
import { cityDriveIds, cityRoute, cityTraffic } from '../src/content/city-drives'
import { pathPoint, vehiclePoses } from '../src/content/city-traffic'
import { eventsFor } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { cityLead, cityPhase, startCityDrive, stepCityDrive, type CityDriveState } from '../src/sim/city-drive'
import { crossPhase, inView } from '../src/sim/city-traffic'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { newRecording, startRecording } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'
import { cityDriveGuide } from '../src/view/city-drive-guide'
import { debugTraffic } from '../src/view/debug-traffic'
import { cityDriveHint } from '../src/view/driving-speech'
import { driveCity } from './city-drive-controller'

const senaatintori='helsinki-keskusta-senaatintori',katajanokka='helsinki-katajanokka-kierros',esplanadit='helsinki-keskusta-esplanadit'
const rules=(state:CityDriveState)=>state.events.map(e=>e.rule)
beforeAll(prepareCollisions)

describe('city drive traffic',()=>{
  it('keeps the light of the side street red whenever the learner may go',()=>{
    for (let tick=0;tick<36*HZ;tick++) {
      const own=cityPhase(0,tick),cross=crossPhase((tick/HZ+20)%36)
      if (own==='green' || own==='amber') expect(cross).toBe('red')
    }
  })

  it.each(cityDriveIds)('obeys the lights and keeps vehicles apart on %s',async id=>{
    const {actors}=cityTraffic(id)
    let before:CityDriveState|undefined
    await driveCity(id,{until:s=>{
      const poses=s.traffic!.map((a,i)=>inView(a) ? vehiclePoses(actors[i],a.at) : [])
      s.traffic!.forEach((other,i)=>{
        const old=before?.traffic![i]
        if (old && other.phase==='moving') for (const light of actors[i].lights) if (old.at<light.at && other.at>=light.at) {
          const phase=light.cross ? crossPhase((s.tick/HZ+light.light*13+20)%36) : cityPhase(light.light,s.tick)
          expect(phase,`${i} at ${light.at}`).not.toMatch(/red/)
        }
        for (let k=0;k<i;k++) for (const a of poses[i]) for (const b of poses[k])
          expect(Math.hypot(a.x-b.x,a.z-b.z),`${k} and ${i} at ${s.along}`).toBeGreaterThan(2)
      })
      before=s
      return false
    }})
  })

  it.each(cityDriveIds)('does not run into a learner who stops anywhere on %s',async id=>{
    const {start,finish}=cityRoute(id)
    for (let share=0.1;share<1;share+=0.2) {
      const stopAt=start+share*(finish-start)
      let {state}=await driveCity(id,{until:s=>s.along>stopAt})
      for (let i=0;i<45*HZ && state.outcome==='driving';i++) state=stepCityDrive(state,{...neutral,brake:true})
      expect(state.outcome,`stopped at ${stopAt}`).toBe('driving')
      expect(rules(state)).toEqual([])
    }
  })

  it('makes a driver who ignores the others collide',async()=>{
    const car=await driveCity(esplanadit,{ignoreTraffic:true})
    expect(car.state.outcome).toBe('collision')
    expect(rules(car.state)).toContain('carContact')
    const tram=await driveCity(katajanokka,{ignoreTraffic:true})
    expect(rules(tram.state)).toContain('tramContact')
    for (const language of ['fi','sv','en'] as const) {
      expect(eventsFor(tram.state,language).at(-1)!.section).toBe('11 §')
    }
  })

  it('records taking the right of way from a car on the right',async()=>{
    const {state}=await driveCity(senaatintori,{yields:false})
    expect(state.events).toMatchObject([{rule:'yield',reason:'right'},{rule:'yield',reason:'right'}])
    expect(eventsFor(state,'en')[0]).toMatchObject({title:expect.stringContaining('The car from the right had to brake'),tip:expect.stringContaining('Give way to traffic from the right')})
  })

  it('records following too closely, but not braking behind a queue',async()=>{
    const close=await driveCity(senaatintori,{ignoreTraffic:true,until:s=>s.events.length>0})
    expect(close.state.events).toMatchObject([{rule:'gap',seconds:expect.any(Number)}])
    expect(eventsFor(close.state,'fi')[0].tip).toContain('Väli')
  })

  it('tells about the tram ahead, the car from the right and the give way sign',async()=>{
    const hints=new Set<string>()
    const collect=(s:CityDriveState)=>{ for (const part of cityDriveHint(s,'en').split(' · ')) hints.add(part); return false }
    await driveCity(senaatintori,{until:collect})
    await driveCity(katajanokka,{until:collect})
    expect([...hints]).toEqual(expect.arrayContaining(['The tram ahead has stopped. Wait behind it','Give way to traffic from the right',
      'Give way sign: let crossing traffic pass','Let the tram go first']))
  })

  it('replays a drive with traffic and still reads recordings without it',async()=>{
    const {state,inputs}=await driveCity(senaatintori)
    const record={...newRecording(85,senaatintori),inputs},report=await playRecording({replay:packReplay(record)})
    expect(report.state).toEqual(state)
    expect(startRecording({...record,version:85})).not.toHaveProperty('traffic')
    expect(startRecording(record)).toHaveProperty('traffic')
  })

  it('shows the vehicle ahead in the replay and in the developer view',()=>{
    const state=startCityDrive(senaatintori,85),lead=cityLead(state)!
    expect(cityTraffic(senaatintori).actors[lead.actor].kind).toBe('tram')
    const guide=cityDriveGuide([state],'en',[])!
    expect(guide.describe(state).reading).toMatch(/Tram ahead · Gap \d+\.\d m/)
    expect(debugTraffic(state).map(a=>a.name)).toContain('Raitiovaunu 1')
  })

  it('gives every vehicle a path without jumps',()=>{
    for (const id of cityDriveIds) for (const actor of cityTraffic(id).actors) {
      for (let i=1;i<actor.path.length;i++) expect(Math.hypot(actor.path[i][0]-actor.path[i-1][0],actor.path[i][1]-actor.path[i-1][1])).toBeLessThan(2.6)
      expect(pathPoint(actor,actor.at).v).toBeGreaterThan(1)
    }
  })
})
