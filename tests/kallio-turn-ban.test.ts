import { expect, it, vi } from 'vitest'
import { Mesh, MeshBasicMaterial, Raycaster, Texture, TextureLoader, Vector3 } from 'three'
import network from '../data/osm/kallio-drive-network-v1.json'
import bans from '../data/osm/kallio-turns-v1.osm.json'
import { buildStreetGraph, findStreetRoute } from '../src/content/kallio-routing'
import { kallioTurnBans, plannedKallioId, plannedRoute, routePoint, routePosition } from '../src/content/kallio-route-drive'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { startKallio } from '../src/sim/kallio'
import { newRecording, reconstruct } from '../src/sim/replay'
import { debugNetwork } from '../src/view/debug-network'
import { kallioDrivingHint } from '../src/view/driving-speech'
import { kallioReplayChecks } from '../src/view/kallio-replay'
import { kallioGround, kallioRestrictionSigns } from '../src/view/street'
import { controllerDrive } from './kallio-controller'

const ends={from:'1525997444',to:'edge-139217744-2-1'}
const route=plannedRoute(ends)
const prohibited={
  steerAt:(along:number,heading:number)=>along>=42 && heading>0.73 ? -0.85 : 0,
  signalAt:(tick:number)=>tick===444 ? 'left' as const : undefined,
  observeAt:(tick:number)=>tick===360 ? {check:'mirror-left' as const} : tick===468 ? {check:'shoulder-left' as const} : {},
}

it('warns only on drives continuing through the restricted approach',()=>{
  const graph=buildStreetGraph(network,bans)
  let blocked=0,right=0,straight=0
  for (const a of graph.places) for (const b of graph.places) {
    const legs=findStreetRoute(graph,a.id,b.id)
    if (!legs?.length) {
      if (findStreetRoute({...graph,bans:[]},a.id,b.id)?.length) blocked++
      continue
    }
    const plan=plannedRoute({from:a.id,to:b.id})
    if (!plan.turnBans.length) continue
    expect(plan.turnBans).toHaveLength(1)
    expect(plan.turnBans[0].ban.id).toBe(1155924)
    if (plan.turnBans[0].straight) {
      expect(b.id).toBe('edge-38026874-1-1')
      expect(plan.steps.at(-1)).toMatchObject({maneuver:'straight',road:{name:'Neljäs linja'}})
      straight++
    } else {
      expect(b.id).toBe(ends.to)
      expect(plan.steps.at(-1)).toMatchObject({maneuver:'right',road:{name:'Siltasaarenkatu'}})
      right++
    }
  }
  expect({blocked,right,straight}).toEqual({blocked:25,right:5,straight:5})
})

it('faces C18 towards the incoming lane with an unobstructed view from the car',()=>{
  const [ban]=kallioTurnBans, {at}=route.turnBans[0]
  const place=routePosition(route,ban)
  expect(place.right).toBeCloseTo(4.2)
  expect(at-place.at).toBeCloseTo(12)
  expect(debugNetwork(startKallio(ends))).toContainEqual({kind:'junction-sign',code:'C18',width:0,points:[{x:ban.x,z:ban.z}]})
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture())
  try {
    const signs=kallioRestrictionSigns(),ground=kallioGround(true)
    const driver=routePoint(route,at-28,1.75)
    const eye=new Vector3(driver.x,1.35,driver.z)
    const direction=new Vector3(ban.x,2.55,ban.z).sub(eye).normalize()
    const ray=new Raycaster(eye,direction)
    const hit=ray.intersectObjects([...ground.children,...signs.children])[0]
    expect(signs.children).toContain(hit.object)
    expect(((hit.object as Mesh).material as MeshBasicMaterial).map).toBeInstanceOf(Texture)
    expect(hit.face!.normal.dot(direction)).toBeLessThan(-0.95)
    for (const group of [signs,ground]) group.traverse(o=>{if (o instanceof Mesh) o.geometry.dispose()})
  } finally { loader.mockRestore() }
})

it('scores the prohibited exit only when confirmed and retains the warning and turn in history',async()=>{
  const {state,frames}=await controllerDrive(ends,prohibited)
  expect(state).toMatchObject({outcome:'off-route',eventTick:state.tick,events:[{tick:state.tick,rule:'turnBan',restriction:1155924}]})
  const saved=assess(state)
  const inputs=frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)
  const record={...newRecording(85,plannedKallioId),kallioRoute:ends,inputs}
  const packed=packReplay(record),replay=reconstruct(record)
  expect((await playRecording(packed,state.tick-1)).state).toMatchObject({outcome:'driving',events:[]})
  expect((await playRecording(packed)).state).toEqual(state)
  for (const language of ['fi','sv','en'] as const) {
    const report=translateSavedAssessment(saved,state,language)
    const [event]=report.events
    expect(event).toMatchObject({severity:'vakava virhe',section:'8 § ja liite 3.3, C18',practiceId:plannedKallioId,lawCheckedOn:'2026-12-19'})
    expect(event.title).toContain(language==='sv' ? 'Fjärde Linjen → Östra Prästgatan' : 'Neljäs linja → Itäinen Papinkatu')
    expect(event.tip).toContain({fi:'Siltasaarenkadulle',sv:'Broholmsgatan',en:'Siltasaarenkatu'}[language])
    const checks=kallioReplayChecks(replay,inputs,[],language)
    const [warning]=[...checks].filter(([,label])=>label.includes('C18'))
    const frame=replay[warning[0]]
    if (frame.world!=='kallio') throw Error('Expected Kallio drive')
    expect(kallioDrivingHint(frame,language)).toContain(warning[1])
    expect(checks.get(state.tick)).toContain(language==='sv' ? 'Östra Prästgatan' : 'Itäinen Papinkatu')
  }
})

it('preserves the generic route departure for v55, with no restriction sign, prompt or grade',async()=>{
  const {state,frames}=await controllerDrive(ends,{...prohibited,version:55})
  expect(state.events).toEqual([{tick:state.tick,rule:'miss'}])
  const inputs=frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)
  const record={...newRecording(85,plannedKallioId),version:55 as const,kallioRoute:ends,inputs}
  const replay=reconstruct(record)
  expect(debugNetwork(state).some(s=>s.kind==='junction-sign' && s.code==='C18')).toBe(false)
  expect(replay.some(f=>f.world==='kallio' && kallioDrivingHint(f,'fi').includes('C18'))).toBe(false)
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('keeps earlier mistakes but focuses the replay on the prohibited turn',async()=>{
  const {state}=await controllerDrive(ends,{steerAt:prohibited.steerAt})
  expect(state.events.map(e=>e.rule)).toEqual(['turnObservation','turnObservation','signal','turnBan'])
  expect(state.eventTick).toBe(state.tick)
})
