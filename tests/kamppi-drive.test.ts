import { expect, it } from 'vitest'
import { Mesh, Raycaster, Vector3 } from 'three'
import map from '../data/osm/kamppi-v1.json'
import { kamppiGraph, kamppiPlaces } from '../src/content/kamppi-routing'
import { findStreetRoute } from '../src/content/kallio-routing'
import { stationFinish, stationFork, stationFrom, stationId, stationLane, stationLights, stationMap, stationPoint, stationTo } from '../src/content/kamppi-station'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { playRecording, scenarioIds } from '../src/sim/headless'
import { startKamppi, stationFront, stationPhase, stepKamppi } from '../src/sim/kamppi'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'
import { stationCrossing, stationHint } from '../src/view/driving-speech'
import { stationGround } from '../src/view/street'
import { stationDrive } from './kamppi-controller'

it('follows exactly the selected one-way station route and binds the recording to it',()=>{
  const graph=kamppiGraph(map),places=kamppiPlaces(graph.places,'fi')
  const endpoints=(id:string)=>places.find(p=>p.id===id)!.nodes
  const legs=findStreetRoute(graph,endpoints(stationFrom),endpoints(stationTo))!
  expect([legs[0].from,...legs.map(l=>l.to)].map(Number)).toEqual(stationMap.nodes)
  expect(stationLights.map(l=>l.id)).toEqual([1001543306,317704054,6138118794])
  expect(stationFork).toBeCloseTo(141.98)
  expect(scenarioIds()).toContain(stationId)
  const record=newRecording(85,stationId)
  expect(record.version).toBe(58)
  expect(startRecording(record)).toEqual(startKamppi())
  for (const change of [{version:57},{scenarioId:'other'},{kallioRoute:{}},{trafficDensity:'low'},{authored:{}}])
    expect(()=>startRecording({...record,...change})).toThrow()
})

it('steers, waits for green and signals through the fork without picking up a fault',async()=>{
  const {state,inputs,waits}=stationDrive()
  expect(state).toMatchObject({outcome:'finished',passedFork:true,nextLight:3,events:[]})
  expect(state.along).toBeGreaterThanOrEqual(stationFinish)
  expect(waits.has(stationLights[0].id)).toBe(true)
  const record={...newRecording(85,stationId),inputs}
  const replay=reconstruct(record)
  const phases=replay.flatMap(s=>s.world==='kamppi' && s.crossedLight!==undefined ? [stationPhase(s.crossedLight,s.tick)] : [])
  expect(phases).toEqual(['green','green','green'])
  expect((await playRecording(packReplay(record))).state).toEqual(state)
  expect(assess(state,'en').scores.filter(s=>s.grade===5)).toHaveLength(3)
})

it('preserves the front bumper crossing, phase, street and assessment in saved history',async()=>{
  const {state,inputs}=stationDrive({ignoreLights:true})
  const record={...newRecording(85,stationId),inputs}
  const replay=reconstruct(record)
  expect(state.events.map(e=>e.rule)).toEqual(['redLight','redLight','redLight'])
  for (const [i,e] of state.events.entries()) {
    const prev=replay[e.tick-1],frame=replay[e.tick]
    if (frame.world!=='kamppi' || prev.world!=='kamppi') throw Error('Wrong drive')
    expect(stationFront(prev)).toBeLessThan(stationLights[i].at)
    expect(stationFront(frame)).toBeGreaterThanOrEqual(stationLights[i].at)
    expect(frame.crossedLight).toBe(i)
    expect(stationCrossing(i,frame.tick,'en')).toBe('Stop line '+(i+1)+' · Red')
  }
  const saved=assess(state)
  for (const lang of ['fi','sv','en'] as const) {
    const report=translateSavedAssessment(saved,state,lang)
    expect(report.events[0]).toMatchObject({section:'74 § ja liite 2, kohta 1',practiceId:stationId,lawCheckedOn:'2026-12-04'})
    expect(report.events[2].title).toContain(lang==='sv' ? 'Stationsplatsen' : 'Asema-aukio')
  }
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('uses the decision at amber onset and treats red and amber together as stop',()=>{
  const at=stationLights[0].at-2.22
  const approaching={...startKamppi(),...stationPoint(at,1.75),along:at,speed:5}
  const cross=(tick:number,committed=false)=>stepKamppi({...approaching,tick:tick-1,committed},neutral)
  expect(cross(11*60).events[0].rule).toBe('redLight')
  expect(cross(20*60).events).toEqual([])
  expect(cross(21*60,true).events).toEqual([])
  expect(cross(21*60).events[0].rule).toBe('amberLight')
  expect(assess(cross(21*60)).events[0]).toMatchObject({section:'74 § ja liite 2, kohta 3',lawCheckedOn:'2026-12-04'})
})

it('separates the wrong branch, missed signal, sustained speeding and pavement contact',()=>{
  const left=stationDrive({leftLane:true}).state
  expect(left).toMatchObject({outcome:'off-route',events:[{rule:'lane'}]})
  expect(stationHint(left,'en')).toContain('missed the Asema-aukio branch')
  const missed=stationDrive({signal:false}).state
  expect(missed).toMatchObject({outcome:'finished',events:[{rule:'signal',fault:'missing'}]})
  expect(assess(missed).suggestion).toBe(stationId)
  expect(assess(missed).events[0].lawCheckedOn).toBe('2026-12-19')
  const fast=stationDrive({speed:9,ignoreLights:true}).state
  expect(fast.events[0]).toMatchObject({rule:'speed',speedKmh:32.4})
  expect(fast.events.at(-1)?.rule).toBe('kerb')
  const report=assess(fast,'en')
  expect(report.events[0]).toMatchObject({section:'8 § ja liite 3.3, C32 ja C34',lawCheckedOn:'2026-12-19'})
  expect(report.events[0].tip).toContain('32.4 km/h')
  expect(report.events.at(-1)?.lawCheckedOn).toBeUndefined()
  expect(fast.outcome).toBe('collision')
})

it('shows a lit signal from the approach and continuous pavement under the car through the bend',()=>{
  const {group,update}=stationGround()
  update(0)
  group.updateMatrixWorld(true)
  const head=group.children.find(c=>c instanceof Mesh && c.material.color.getHex()===0xff3529)
  if (!(head instanceof Mesh)) throw Error('Missing red signal')
  const eye=stationPoint(35,1.4)
  const start=new Vector3(eye.x,1.35,eye.z)
  expect(new Raycaster(start,head.position.clone().sub(start).normalize()).intersectObjects(group.children)[0].object).toBe(head)
  update(12*60)
  expect(head.material.color.getHex()).toBe(0x283336)
  for (let at=21;at<stationFinish;at+=2) {
    const {x,z}=stationPoint(at,stationLane(at))
    const hit=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0)).intersectObjects(group.children)[0]
    expect(Math.abs(hit.point.y)).toBeLessThan(0.04)
  }
  group.traverse(o=>{if(o instanceof Mesh) o.geometry.dispose()})
})
