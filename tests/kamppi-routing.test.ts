import { expect, it } from 'vitest'
import map from '../data/osm/kamppi-v1.json'
import { findStreetRoute } from '../src/content/kallio-routing'
import { kamppiGraph, kamppiPlaces, kamppiSteps } from '../src/content/kamppi-routing'

const graph=kamppiGraph(map)
const places=kamppiPlaces(graph.places,'fi')
const nodes=(name:string)=>places.find(p=>p.id===name)!.nodes
const start=nodes('Mannerheimintie · pohjoisreuna'),end=nodes('Annankatu / Eerikinkatu')

it('offers one choice per junction and keeps carriageways separate while finding the nearest reachable endpoint',()=>{
  expect(graph.places).toHaveLength(100)
  expect(start).toHaveLength(2)
  for (const language of ['fi','sv','en'] as const) {
    const choices=kamppiPlaces(graph.places,language)
    expect(choices).toHaveLength(79)
    expect(new Set(choices.map(c=>c.label)).size).toBe(79)
    expect(choices.find(c=>c.id==='Mannerheimintie · pohjoisreuna')?.nodes).toEqual(start)
  }
  const route=findStreetRoute(graph,start,end)!
  expect(route[0].from).toBe('edge-29507724-4-0')
  expect(kamppiSteps(graph,route).map(s=>[s.maneuver,s.road.sv,Math.round(s.length)])).toEqual([
    ['follow','Mannerheimvägen',159],['straight','Mannerheimvägen',53],['straight','Mannerheimvägen',147],
    ['right','Simonsgatan',250],['left','Annegatan',142],
  ])
  expect(findStreetRoute(graph,end,start)).toBeUndefined()
  expect(findStreetRoute(graph,start,start)).toEqual([])
  const postikatu=nodes('Mannerheimintie / Postikatu')
  expect(findStreetRoute(graph,start,postikatu)?.at(-1)?.to).toBe('317704521')
  expect(findStreetRoute(graph,nodes('Bulevardi · eteläreuna'),postikatu)?.at(-1)?.to).toBe('175882281')
  const station=findStreetRoute(graph,start,nodes('Kaivokatu · itäreuna'))!
  expect(kamppiSteps(graph,station)[2]).toMatchObject({maneuver:'left',road:{name:'Postikatu'},choice:{lanes:[1,2]}})
})

it('distinguishes a shared lane, two through lanes and a dedicated right lane on Mannerheimintie',()=>{
  const route=findStreetRoute(graph,start,end)!
  const steps=kamppiSteps(graph,route)
  expect(steps.map(s=>s.choice?.lanes)).toEqual([undefined,[2],[3,4],[3],undefined])
  expect(steps[1].choice).toMatchObject({arrows:[['left'],['through','right']],move:'through'})
  expect(steps[3].choice).toMatchObject({arrows:[['through'],['through'],['right']],move:'right'})
  expect(steps.reduce((n,s)=>n+s.length,0)).toBeCloseTo(route.reduce((n,l)=>n+l.length,0))
  const shorter=findStreetRoute(graph,start,nodes('Mannerheimintie / Postikatu'))!
  expect(kamppiSteps(graph,shorter).some(s=>s.choice?.junction==='317704521')).toBe(false)
})

it('takes the right branch at Asema-aukio even though its first segment looks straight',()=>{
  const kaivo=nodes('Kaivokatu / Keskuskatu')
  const station=findStreetRoute(graph,kaivo,nodes('Asema-aukio / Postikatu'))!
  const onward=findStreetRoute(graph,kaivo,nodes('Kaivokatu / Mannerheimintie'))!
  expect(kamppiSteps(graph,station)[1]).toMatchObject({fork:true,maneuver:'right',choice:{lanes:[2],junction:'25413719'}})
  expect(kamppiSteps(graph,onward)[1]).toMatchObject({fork:false,maneuver:'straight',choice:{lanes:[1],junction:'25413719'}})
})

it('uses the travel side and withholds lane advice when the approach has ambiguous arrows or a bus lane',()=>{
  const side={lanes:2,turn:['through','right'],tram:null,bus:0}
  const road={...map.roads[0],name:'Main',nodes:[2,1],id:1,direction:0,backward:side,forward:{...side,turn:['left','through']}}
  const exits=[{...road,id:2,nodes:[2,3]},{...road,id:3,name:'Branch',nodes:[2,4]}]
  for (const backward of [side,{...side,bus:1},{...side,turn:['none','right']},{...side,turn:['right']},{...side,turn:['through;right','right']}]) {
    const net=kamppiGraph({...map,nodes:{1:[0,1],2:[0,0],3:[0,-1],4:[1,0]},roads:[{...road,backward},...exits],turns:[]})
    const legs=findStreetRoute(net,'1','4')!
    const turn=kamppiSteps(net,legs)[1]
    expect(turn.maneuver).toBe('right')
    expect(turn.choice?.lanes).toEqual(backward===side ? [2] : undefined)
  }
})

it('keeps only through car lanes and clips all legs at the edge of the map',()=>{
  const roads=new Set<number>()
  for (const row of graph.outgoing.values()) for (const leg of row) {
    roads.add(leg.road.id)
    for (const [x,y] of [leg.start,leg.end]) {
      expect(Math.abs(x)).toBeLessThanOrEqual(map.width/2+1e-8)
      expect(Math.abs(y)).toBeLessThanOrEqual(map.height/2+1e-8)
    }
  }
  const restricted=map.roads.filter(r=>r.access || r.cars===false)
  expect(restricted).toHaveLength(68)
  expect(restricted.filter(r=>roads.has(r.id))).toEqual([])
  const side={lanes:1,turn:null,tram:null,bus:0}
  const road={...map.roads[0],nodes:[1,2],direction:0,forward:{...side,bus:1},backward:side}
  const bus=kamppiGraph({...map,nodes:{1:[1,0],2:[2,0]},roads:[road],turns:[]})
  expect(findStreetRoute(bus,'1','2')).toBeUndefined()
  expect(findStreetRoute(bus,'2','1')).toHaveLength(1)
})

it('honours both mandatory and prohibited exits, including the passenger-car exception',()=>{
  // Only a left turn from Simonkatu, and no left turn from Pohjoinen Rautatiekatu.
  for (const [a,b] of [['7862118553','389498055'],['11752414542','25416262']]) {
    expect(findStreetRoute({...graph,bans:[]},a,b)).toHaveLength(2)
    expect(findStreetRoute(graph,a,b)?.length).not.toBe(2)
  }
  expect(findStreetRoute(graph,'7862118553','315285583')).toHaveLength(2)
  expect(findStreetRoute(graph,'295570989','295946126')?.map(l=>l.road.id)).toEqual([77652490,77650250])
})

it('groups roundabout arcs with the selected exit and preserves the distance when B is on the circle',()=>{
  const origin=nodes('Albertinkatu · eteläreuna')
  for (const goal of [end,nodes('Lapinlahdenkatu / Malminrinne')]) {
    const route=findStreetRoute(graph,origin,goal)!
    const steps=kamppiSteps(graph,route)
    expect(steps.reduce((n,s)=>n+s.length,0)).toBeCloseTo(route.reduce((n,l)=>n+l.length,0))
    if (goal===end) {
      expect(steps.filter(s=>s.exit).map(s=>[s.exit,s.road.name])).toEqual([[2,'Malminrinne'],[1,'Malminkatu']])
    } else expect(steps.at(-1)?.road.roundabout).toBe(true)
  }
})
