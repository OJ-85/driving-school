import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { controllerDrive } from './kallio-controller'
import { assess } from '../src/learning/assessment'
import { debugTraffic } from '../src/view/debug-traffic'
import { debugNetwork } from '../src/view/debug-network'
import { kallioWalkerPoint, kallioYieldText } from '../src/content/kallio-crossings'
import { defaultKallioRoute, plannedKallioId, plannedRoute, routePoint } from '../src/content/kallio-route-drive'
import { kallioId } from '../src/content/kallio-approach'
import { plannedNavigation, startKallio, stepKallio } from '../src/sim/kallio'
import { neutral } from '../src/sim/vehicle'
import { newRecording, startRecording } from '../src/sim/replay'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { navigationSpeech } from '../src/view/driving-speech'
import crossings from '../data/osm/kallio-crossings-v1.json'
import signs from '../data/osm/kallio-crossing-signs-v1.json'
import network from '../data/osm/kallio-drive-network-v1.json'
import { kallioTracks, tramClearance } from '../src/content/kallio-tracks'
import bans from '../data/osm/kallio-turns-v1.osm.json'
import { buildStreetGraph, findStreetRoute } from '../src/content/kallio-routing'
import { plannedJunctions, plannedJunctionRadius } from '../src/content/kallio-route-drive'

beforeAll(prepareCollisions)

it('shows mapped E1 signs on the church approach and the full driving network',()=>{
  const signs=(route?:typeof defaultKallioRoute)=>debugNetwork(startKallio(route)).filter(s=>s.kind==='junction-sign' && s.code==='E1')
  expect(signs()).toHaveLength(5)
  expect(signs().map(s=>s.points[0])).toContainEqual({x:4.57,z:52.98})
  expect(signs(defaultKallioRoute)).toHaveLength(16)
})

it('places pedestrians on the approaching driver’s right and keeps version 45 drives free of actors',async()=>{
  const reverse={from:'1525997449',to:'1525997444'}
  const a=startKallio(defaultKallioRoute).pedestrians![0],b=startKallio(reverse).pedestrians![0]
  expect(startKallio(reverse,526).pedestrians![0].walker.speed).not.toBe(b.walker.speed)
  expect(startRecording({...newRecording(85,plannedKallioId),kallioRoute:reverse})).toEqual(startKallio(reverse))
  expect(a.site.id).toBe(b.site.id)
  expect(a.site.axis).toEqual(b.site.axis.map(v=>-v))
  for (const actor of [a,b]) {
    const p=kallioWalkerPoint(actor.walker.x,actor.site)
    expect(Math.hypot(p.x-actor.site.point[0],p.z-actor.site.point[1])).toBeCloseTo(4.3)
  }
  const saved=await controllerDrive(reverse,{version:45})
  const record={...newRecording(85,plannedKallioId),version:45 as const,kallioRoute:reverse,
    inputs:saved.frames.flatMap(frame=>Array(6).fill(frame)).slice(0,saved.state.tick)}
  expect(saved.state).toMatchObject({outcome:'finished',tick:1583})
  expect(saved.state.pedestrians).toBeUndefined()
  expect((await playRecording(packReplay(record))).state).toEqual(saved.state)
})

it('signals and yields on all 119 routes and restores all six pedestrians on the busiest routes',async()=>{
  const graph=buildStreetGraph(network,bans)
  let drives=0,count=0,signed=0,routes=0,turns=0
  let cyclistRoutes=0,oncomingRoutes=0
  const signedSites=new Set<number>()
  for (const a of graph.places) for (const b of graph.places) {
    const ends={from:a.id,to:b.id}
    if (!findStreetRoute(graph,a.id,b.id)?.length) continue
    const {state,frames,yieldTick}=await controllerDrive(ends)
    expect(state).toMatchObject({outcome:'finished',events:[]})
    const route=plannedRoute(ends)
    if (startKallio(ends).oncoming) {
      oncomingRoutes++
      expect(ends.from).toBe('edge-75731410-1-1')
      expect(state.oncoming).toBeUndefined()
    }
    const expectedTurns=route.steps.filter(s=>s.maneuver==='left' || s.maneuver==='right').length
    expect(state.turnSignals?.correct).toBe(expectedTurns)
    expect(state.turnObservation?.correct).toBe(expectedTurns)
    expect(state.turnPosition?.correct).toBe(expectedTurns)
    routes++
    turns+=expectedTurns
    const actors=state.pedestrians ?? []
    if (state.cyclist) {
      cyclistRoutes++
      expect(route.cyclingSite?.id).toBe(1525997449)
      expect(state.cyclist.at).toBeGreaterThan(0)
    }
    expect(actors.every(p=>p.walker.started)).toBe(true)
    if (actors.length) drives++
    count+=actors.length
    for (const {site} of actors) {
      if (site.signId===undefined) continue
      const sign=signs.find(p=>p.id===site.signId)!
      const crossing=crossings.find(c=>c.id===site.id)!
      expect(crossing).toMatchObject({marked:false,construction:false})
      expect(sign.crossing).toBe(crossing.id)
      const approach=routePoint(route,site.at-0.01)
      const towardDriver=Math.cos(approach.heading+sign.yaw!)
      expect(towardDriver).toBeGreaterThanOrEqual(Math.SQRT1_2)
      signedSites.add(site.id)
      signed++
    }
    if (actors.length!==6) continue
    expect(assess(state,'en').scores).toContainEqual(expect.objectContaining({grade:5,strength:expect.stringContaining(kallioYieldText.en.strength)}))
    const record={...newRecording(85,plannedKallioId),kallioRoute:ends,inputs:frames.flatMap(frame=>Array(6).fill(frame)).slice(0,state.tick)}
    const saved=packReplay(record),mid=(await playRecording(saved,yieldTick)).state
    expect(mid.world==='kallio' && mid.pedestrians?.filter(p=>p.walker.started)).toHaveLength(1)
    expect(debugTraffic(mid).filter(actor=>actor.action==='Ylittää suojatietä')).toHaveLength(1)
    expect((await playRecording(saved)).state).toEqual(state)
  }
  expect({drives,count,signed,locations:signedSites.size}).toEqual({drives:91,count:227,signed:108,locations:5})
  expect(cyclistRoutes).toBe(36)
  expect(oncomingRoutes).toBe(12)
  expect({routes,turns}).toEqual({routes:119,turns:102})
},45_000)

it('records a measured near miss and restores obstruction and contact on the actual street',async()=>{
  const ends={from:'1525997449',to:'1525997444'}
  const near=await controllerDrive(ends,{ignoreCrossings:[315726910],speed:4.75})
  expect(near.state.events).toEqual([{tick:482,crossingId:315726910,rule:'nearMiss',closePass:{gap:expect.closeTo(0.498,2),speedKmh:expect.closeTo(17.02,1)}}])
  const {state,frames}=await controllerDrive(ends,{ignoreCrossings:[315726910],speed:7.8})
  expect(state).toMatchObject({outcome:'collision',tick:365,eventTick:365,events:[{tick:361,rule:'yield',crossingId:315726910},{tick:365,rule:'contact',crossingId:315726910}]})
  const event=assess(state,'sv').events[1]
  expect(event.title).toContain('Östra Prästgatan')
  expect(event.practiceId).toBe(plannedKallioId)
  const saved=packReplay({...newRecording(85,plannedKallioId),kallioRoute:ends,inputs:frames.flatMap(frame=>Array(6).fill(frame)).slice(0,365)})
  expect((await playRecording(saved,364)).state.outcome).toBe('driving')
  expect((await playRecording(saved)).state).toEqual(state)
})

it('restores a version 46 fault at the second crossing when the learner yielded elsewhere',async()=>{
  const ends={from:'edge-75731410-1-1',to:'edge-36732482-2-0'}
  const {state,frames}=await controllerDrive(ends,{version:46,ignoreCrossings:[315726910],speed:4.75})
  expect(state).toMatchObject({outcome:'finished',events:[{tick:2839,rule:'nearMiss',crossingId:315726910}]})
  expect(state.pedestrians?.filter(p=>p.walker.yielded).map(p=>p.site.id)).toEqual([316250676,426945072])
  const report=assess(state,'en')
  expect(report.events[0].title).toContain('Itäinen Papinkatu')
  expect(report.scores.every(row=>!row.strength)).toBe(true)
  const saved=packReplay({...newRecording(85,plannedKallioId),version:46,kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)})
  expect((await playRecording(saved)).state).toEqual(state)
})

it('uses the facing sign on each approach and restores impact and localized feedback at a sign-only crossing',async()=>{
  const ends={from:'1525997449',to:'edge-37933106-1-0'}
  const reversed={from:ends.to,to:ends.from}
  const actor=startKallio(ends).pedestrians![0]
  expect(actor.site).toMatchObject({id:316258302,signId:3100964801,street:'Agricolankatu'})
  expect(startKallio(reversed).pedestrians![0].site).toMatchObject({id:316258302,signId:2059744034})
  const oneSign={from:'1525997447',to:'edge-36732482-2-0'}
  expect(plannedRoute(oneSign).walkingSites.map(s=>s.id)).toContain(426945083)
  expect(plannedRoute({from:oneSign.to,to:oneSign.from}).walkingSites.map(s=>s.id)).not.toContain(426945083)
  expect(startRecording({...newRecording(85,plannedKallioId),version:46,kallioRoute:ends})).not.toHaveProperty('pedestrians')
  const {state,frames}=await controllerDrive(ends,{speed:7.8,ignoreCrossings:[actor.site.id]})
  expect(state).toMatchObject({outcome:'collision',tick:642,events:[{tick:642,rule:'contact',crossingId:316258302}]})
  const saved=packReplay({...newRecording(85,plannedKallioId),kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)})
  expect((await playRecording(saved,641)).state.outcome).toBe('driving')
  expect((await playRecording(saved)).state).toEqual(state)
  for (const lang of ['fi','sv','en'] as const) {
    const event=assess(state,lang).events[0]
    expect(event.tip).toContain('E1')
    expect(event.title).toContain(lang==='sv' ? 'Agricolagatan' : 'Agricolankatu')
  }
})
it('drives the three-street default route using steering and pedals and replays its turn and arrival',async()=>{
  const record=newRecording(85,plannedKallioId),route=plannedRoute(record.kallioRoute!)
  const phases=new Set<string>()
  let state=startKallio(defaultKallioRoute),firstRight=0
  for (let i=0;i<5000 && state.outcome==='driving';i++) {
    const cue=plannedNavigation(state)
    phases.add(cue.action)
    const indicate=!firstRight && cue.action==='right'
    if (indicate) firstRight=state.tick
    const target=routePoint(route,Math.min(route.length,state.along+7),1.75)
    const dx=target.x-state.x,dz=target.z-state.z,angle=Math.atan2(dx,-dz)-state.heading
    const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(angle),Math.hypot(dx,dz))/0.52))
    const actor=state.pedestrians?.find(p=>p.site.at>state.along && p.walker.x>0)
    const stop=actor ? actor.site.at-9 : route.arrivalAt
    const input={...neutral,analog:true as const,steer,gas:state.speed<4.2 && state.along<stop-0.8,brake:state.along>=stop-state.speed**2/13-0.4,
      ...(indicate && {signal:'right' as const,check:'mirror-right' as const}),
      ...(firstRight && state.tick===firstRight+6 ? {check:'shoulder-right' as const} : {})}
    record.inputs.push(input)
    state=stepKallio(state,input)
  }
  expect([...phases]).toEqual(['follow','yield','straight','right','bay','stop'])
  expect(state).toMatchObject({outcome:'finished',speed:0,events:[]})
  const replay=packReplay(record)
  expect((await playRecording(replay)).state).toEqual(state)
  const turn=(await playRecording(replay,firstRight)).state
  expect(navigationSpeech(turn,'sv')).toMatchObject({recording:'kallio/right',text:'Sväng höger · Femte Linjen'})
})

it('keeps the full stopping area clear of crossings and junctions over every connected endpoint pair',()=>{
  const graph=buildStreetGraph(network,bans)
  let unchanged=0,moved=0,through=0
  const stopChanges=[]
  for (const from of graph.places) for (const to of graph.places) {
    if (!findStreetRoute(graph,from.id,to.id)?.length) continue
    const ends={from:from.id,to:to.id},route=plannedRoute(ends)
    const previous=plannedRoute(ends,false,false)
    if (previous.bayStart!==route.bayStart || previous.through!==route.through) stopChanges.push(ends)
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
      for (const {line} of kallioTracks) for (let j=1;j<line.length;j++) {
        const [x,z]=line[j-1],dx=line[j][0]-x,dz=line[j][1]-z
        const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz)))
        if (Math.hypot(p.x-x-t*dx,p.z-z-t*dz)<tramClearance) throw Error('Bay blocks track on '+from.id+' → '+to.id)
      }
      if (plannedJunctions.some(j=>Math.hypot(p.x-j.point[0],p.z-j.point[1])<plannedJunctionRadius+5))
        throw Error('Bay beside a junction on '+from.id+' → '+to.id)
      for (let ahead=0;ahead<=5;ahead+=0.5) {
        const x=p.x+ahead*Math.sin(p.heading),z=p.z-ahead*Math.cos(p.heading)
        if (crossings.some(({point:[cx,cz],axis:[dx,dz]})=>Math.abs((x-cx)*dx+(z-cz)*dz)<=3.5 && Math.abs((z-cz)*dx-(x-cx)*dz)<=1.5))
          throw Error('Bay reaches a crossing on '+from.id+' → '+to.id)
      }
    }
  }
  expect({unchanged,moved,through}).toEqual({unchanged:35,moved:57,through:27})
  expect(stopChanges).toHaveLength(7)
})

it('plays an original version 2 gamepad drive to its original bay and uses the relocated bay in new recordings',async()=>{
  const ends={from:'1525997449',to:'1525997444'}
  const record={...newRecording(85,plannedKallioId),version:2 as const,kallioRoute:ends}
  const old=plannedRoute(ends,true),current=plannedRoute(ends)
  expect(newRecording(85,plannedKallioId).version).toBe(55)
  expect(old.bayStart-current.bayStart).toBeGreaterThan(12)
  let s=startKallio(ends,85,2)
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
