import { expect, it } from 'vitest'
import network from '../data/osm/kallio-drive-network-v1.json'
import bans from '../data/osm/kallio-turns-v1.osm.json'
import { buildStreetGraph, findStreetRoute } from '../src/content/kallio-routing'
import { plannedKallioId, plannedRoute, recordedKallioRoute } from '../src/content/kallio-route-drive'
import { eventsFor } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct } from '../src/sim/replay'
import { kallioDrivingHint, navigationSpeech } from '../src/view/driving-speech'
import { controllerDrive } from './kallio-controller'
import { kallioGuide } from '../src/view/kallio-guide'

const ends={from:'1525997444',to:'edge-38026874-1-1'}

it('keeps every finish beyond the last intermediate junction, even if the street name stays the same',()=>{
  const graph=buildStreetGraph(network,bans)
  const junctions=new Set(graph.places.filter(p=>!p.side).map(p=>p.id))
  let changed=0,drives=0
  for (const a of graph.places) for (const b of graph.places) {
    const legs=findStreetRoute(graph,a.id,b.id)
    if (!legs?.length) continue
    const pair={from:a.id,to:b.id}
    const route=plannedRoute(pair),old=plannedRoute(pair,51)
    let at=0,last=0
    for (const leg of legs) {
      if (junctions.has(leg.from)) last=at
      at+=leg.length
    }
    expect(route.bayStart).toBeGreaterThan(last)
    drives++
    if (route.bayStart===old.bayStart) continue
    expect(b.id).toBe(ends.to)
    expect(old.bayEnd).toBeLessThan(last)
    expect(route.through).toBe(true)
    expect(route.length-route.arrivalAt).toBeCloseTo(3)
    changed++
  }
  expect({drives,changed}).toEqual({drives:119,changed:5})
})

it.each([56,57] as const)('restores the original arrival, speech and sign prompt for v%i',async version=>{
  const {state,frames}=await controllerDrive(ends,{version})
  const route=recordedKallioRoute(state)
  expect(state).toMatchObject({outcome:'finished',events:[]})
  expect(route.walkingSites).toEqual([])
  const inputs=frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)
  const record={...newRecording(85,plannedKallioId),version,kallioRoute:ends,inputs}
  expect((await playRecording(packReplay(record))).state).toEqual(state)
  const replay=reconstruct(record)
  const guide=kallioGuide(replay,'en',inputs)!
  expect(guide.timeline.at(-1)).toMatchObject({tick:state.tick,key:version===56?'bay-stop':'gate-passed'})
  if(version===57) {
    expect(guide.timeline.some(m=>m.key.startsWith('bay-'))).toBe(false)
    expect(guide.describe(state).message).toContain('Drive between the blue finish markers')
    expect(guide.describe(state).reading).not.toContain('Inside the bay')
  }
  const approach=replay.find(s=>s.world==='kallio' && kallioDrivingHint(s,'en').includes('C18'))
  if (version===56) {
    expect(approach).toBeUndefined()
    expect(state.speed).toBe(0)
    expect(route.length-state.along).toBeGreaterThan(45)
  } else {
    expect(approach).toBeDefined()
    expect(navigationSpeech(approach!,'en')).toMatchObject({recording:'kallio/straight',text:'Continue straight · Neljäs linja'})
    expect(state.speed).toBeGreaterThan(0)
    expect(route.length-state.along).toBeLessThanOrEqual(3)
  }
})

it('directs the learner straight after a prohibited turn on the southbound route',async()=>{
  const {state}=await controllerDrive(ends,{steerAt:(along,h)=>along>=42 && h>0.73 ? -0.85 : 0})
  expect(state.events.at(-1)).toMatchObject({rule:'turnBan',restriction:1155924})
  for (const language of ['fi','sv','en'] as const) {
    const tip=eventsFor(state,language).at(-1)!.tip
    expect(tip).toContain({fi:'Jatka suoraan Neljättä linjaa',sv:'Fortsätt rakt fram på Fjärde Linjen',en:'Continue straight on Neljäs linja'}[language])
  }
})
