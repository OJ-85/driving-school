import { expect, it } from 'vitest'
import { defaultKallioRoute, plannedKallioId, plannedRoute, routePoint } from '../src/content/kallio-route-drive'
import { kallioId } from '../src/content/kallio-approach'
import { plannedNavigation, startKallio, stepKallio } from '../src/sim/kallio'
import { neutral } from '../src/sim/vehicle'
import { newRecording, startRecording } from '../src/sim/replay'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { navigationSpeech } from '../src/view/driving-speech'
import crossings from '../data/osm/kallio-crossings-v1.json'
import network from '../data/osm/kallio-drive-network-v1.json'
import bans from '../data/osm/kallio-turns-v1.osm.json'
import { buildStreetGraph, findStreetRoute } from '../src/content/kallio-routing'
import { plannedJunctions, plannedJunctionRadius } from '../src/content/kallio-route-drive'

it('drives the three-street default route using steering and pedals and replays its turn and arrival',async()=>{
  const record=newRecording(85,plannedKallioId),route=plannedRoute(record.kallioRoute!)
  const phases=new Set<string>()
  let state=startKallio(defaultKallioRoute),firstRight=0
  for (let i=0;i<5000 && state.outcome==='driving';i++) {
    const cue=plannedNavigation(state)
    phases.add(cue.action)
    if (!firstRight && cue.action==='right') firstRight=state.tick
    const target=routePoint(route,Math.min(route.length,state.along+7),1.75)
    const dx=target.x-state.x,dz=target.z-state.z,angle=Math.atan2(dx,-dz)-state.heading
    const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(angle),Math.hypot(dx,dz))/0.52))
    const stop=(route.bayStart+route.bayEnd)/2
    const input={...neutral,analog:true as const,steer,gas:state.speed<4.2 && state.along<stop-0.8,brake:state.along>=stop-state.speed**2/13-0.4}
    record.inputs.push(input)
    state=stepKallio(state,input)
  }
  expect([...phases]).toEqual(['follow','straight','right','bay','stop'])
  expect(state).toMatchObject({outcome:'finished',speed:0,events:[]})
  const replay=packReplay(record)
  expect((await playRecording(replay)).state).toEqual(state)
  const turn=(await playRecording(replay,firstRight)).state
  expect(navigationSpeech(turn,'sv')).toMatchObject({recording:'kallio/right',text:'Sväng höger · Femte Linjen'})
})

it('keeps the full stopping area clear of crossings and junctions over every connected endpoint pair',()=>{
  const graph=buildStreetGraph(network,bans)
  let unchanged=0,moved=0,through=0
  for (const from of graph.places) for (const to of graph.places) {
    if (!findStreetRoute(graph,from.id,to.id)?.length) continue
    const ends={from:from.id,to:to.id},route=plannedRoute(ends)
    if (route.through) {
      through++
      expect(route.bayStart).toBeGreaterThan(3)
      continue
    }
    if (route.bayEnd<route.length-1) moved++
    else unchanged++
    expect(route.bayEnd-route.bayStart).toBeCloseTo(9)
    expect(route.bayStart).toBeGreaterThanOrEqual(route.steps.at(-1)!.at)
    for (let i=0;i<=18;i++) for (const right of [0,1.75,3.5]) {
      const p=routePoint(route,route.bayStart+i/2,right)
      if (plannedJunctions.some(j=>Math.hypot(p.x-j.point[0],p.z-j.point[1])<plannedJunctionRadius+5))
        throw Error('Bay beside a junction on '+from.id+' → '+to.id)
      for (let ahead=0;ahead<=5;ahead+=0.5) {
        const x=p.x+ahead*Math.sin(p.heading),z=p.z-ahead*Math.cos(p.heading)
        if (crossings.some(({point:[cx,cz],axis:[dx,dz]})=>Math.abs((x-cx)*dx+(z-cz)*dz)<=3.5 && Math.abs((z-cz)*dx-(x-cx)*dz)<=1.5))
          throw Error('Bay reaches a crossing on '+from.id+' → '+to.id)
      }
    }
  }
  expect({unchanged,moved,through}).toEqual({unchanged:41,moved:58,through:20})
})

it('plays an original version 2 gamepad drive to its original bay and uses the relocated bay in new recordings',async()=>{
  const ends={from:'1525997449',to:'1525997444'}
  const record={...newRecording(85,plannedKallioId),version:2 as const,kallioRoute:ends}
  const old=plannedRoute(ends,true),current=plannedRoute(ends)
  expect(newRecording(85,plannedKallioId).version).toBe(45)
  expect(old.bayStart-current.bayStart).toBeGreaterThan(12)
  let s=startKallio(ends,true)
  while (s.outcome==='driving' && s.tick<4000) {
    const target=routePoint(old,Math.min(old.length,s.along+7),1.75),dx=target.x-s.x,dz=target.z-s.z
    const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(Math.atan2(dx,-dz)-s.heading),Math.hypot(dx,dz))/0.52))
    const stop=old.length-5.5
    const input={...neutral,analog:true as const,steer,gas:s.speed<4.2 && s.along<stop-0.8,brake:s.along>=stop-s.speed**2/13-0.4}
    for (let i=0;i<6 && s.outcome==='driving';i++) { record.inputs.push(input); s=stepKallio(s,input) }
  }
  expect(s).toMatchObject({outcome:'finished',tick:1770})
  const packed=packReplay(record)
  expect((await playRecording(packed)).state).toEqual(s)
  expect((await playRecording({...packed,version:45})).state.outcome).toBe('off-route')
})

it('distinguishes a wrong street from leaving the carriageway and requires the whole car in the destination bay',()=>{
  const route=plannedRoute(defaultKallioRoute),state=startKallio(defaultKallioRoute)
  const other=plannedRoute({from:'1525997449',to:'edge-75731410-1-1'})
  expect(stepKallio({...state,...routePoint(other,other.length-12,1.75)},neutral)).toMatchObject({outcome:'off-route',events:[{rule:'miss'}]})
  expect(stepKallio({...state,...routePoint(route,40,9)},neutral)).toMatchObject({outcome:'collision',events:[{rule:'kerb'}]})
  for (const [at,right] of [[route.bayStart,1.75],[route.bayEnd,1.75],[route.length-5,-1.75]]) {
    expect(stepKallio({...state,...routePoint(route,at,right)},neutral).outcome).toBe('driving')
  }
})

it('requires forward travel in the right lane through the finish markers on a short final street',()=>{
  const ends={from:'edge-36732490-5-0',to:'1525997447'},route=plannedRoute(ends)
  expect(route.through).toBe(true)
  const atGate=(right:number,speed:number)=>({...startKallio(ends),...routePoint(route,route.bayStart-0.01,right),along:route.bayStart-0.01,speed})
  const approaching=atGate(1.75,3)
  expect(navigationSpeech(approaching,'sv')).toMatchObject({recording:'kallio/through',text:'Kör mellan de blå målmarkeringarna i höger körfält.'})
  expect(stepKallio(atGate(1.75,0),neutral).outcome).toBe('driving')
  expect(stepKallio(atGate(-1.75,3),neutral).outcome).toBe('driving')
  expect(stepKallio(approaching,neutral)).toMatchObject({outcome:'finished',events:[]})
})

it('rejects unknown, forbidden and missing route selections along with route data on unrelated recordings',()=>{
  const record=newRecording(85,plannedKallioId)
  for (const selection of [undefined,{}, {from:'missing',to:'1525997444'},{from:'1525997444',to:'1525997449'},
    {from:defaultKallioRoute.to,to:defaultKallioRoute.from},{from:'1525997444',to:'1525997444'}]) {
    expect(()=>startRecording({...record,kallioRoute:selection})).toThrow()
  }
  for (const scenarioId of [kallioId,'koivula-practice']) expect(()=>startRecording({...record,scenarioId})).toThrow()
})
