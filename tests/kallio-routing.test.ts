import { expect, it } from 'vitest'
import map from '../data/osm/kallio-v1.json'
import bans from '../data/osm/kallio-turns-v1.osm.json'
import { buildStreetGraph, findStreetRoute, routeSteps } from '../src/content/kallio-routing'

const graph = buildStreetGraph(map,bans)
const church = '1525997431', agricola = '1525997449', suonio = '1525997444', fifth = 'edge-75718296-2-1'

it('plans a measured route to the map edge and groups way fragments into maneuvers',()=>{
  const route = findStreetRoute(graph,church,fifth)!
  expect(graph.places).toHaveLength(13)
  expect(routeSteps(route).map(s=>[s.maneuver,s.road.name,Math.round(s.length)])).toEqual([
    ['follow','Itäinen Papinkatu',85],['straight','Agricolankatu',67],['right','Viides linja',73],
  ])
  expect(route.reduce((total,leg)=>total+leg.length,0)).toBeCloseTo(225.15,2)
  expect(findStreetRoute(graph,fifth,church)).toBeUndefined()
  expect(findStreetRoute(graph,church,church)).toEqual([])
  for (const legs of graph.outgoing.values()) for (const leg of legs) for (const [x,z] of [leg.start,leg.end]) {
    expect(Math.abs(x)).toBeLessThanOrEqual(map.width/2+1e-8)
    expect(Math.abs(z)).toBeLessThanOrEqual(map.height/2+1e-8)
  }
})

it('enforces the actual no-left-turn relation only for the specified arrival',()=>{
  expect(bans).toMatchObject([{id:1155924,version:2,restriction:'no_left_turn',via:Number(church)}])
  expect(findStreetRoute(graph,suonio,agricola)).toBeUndefined()
  expect(findStreetRoute(buildStreetGraph(map,[]),suonio,agricola)).toBeDefined()
  expect(routeSteps(findStreetRoute(graph,agricola,suonio)!).at(-1)?.maneuver).toBe('right')
  expect(findStreetRoute(graph,'edge-38026874-1-1',agricola)).toBeDefined()
})

const road = (id:number,nodes:number[],direction=0)=>({id,nodes,direction,name:String(id),sv:null})
it('finds a longer permitted arrival instead of abandoning the destination',()=>{
  const g = buildStreetGraph({width:100,height:100,nodes:{1:[0,0],2:[5,0],3:[5,-5],4:[5,6]},roads:[
    road(11,[1,2]),road(12,[2,3]),road(13,[1,4,2]),
  ]},[{from:11,via:2,to:12}])
  const result = findStreetRoute(g,'1','3')!
  expect(result.map(l=>l.road.id)).toEqual([13,13,12])
  expect(routeSteps(findStreetRoute(buildStreetGraph(map,[]),suonio,agricola)!).at(-1)?.maneuver).toBe('left')
})

it('clips through roads, splits off-map excursions and never joins coincident independent nodes',()=>{
  const g = buildStreetGraph({width:10,height:10,nodes:{1:[-9,0],2:[9,0],3:[0,3],4:[0,3],5:[2,4]},roads:[
    road(1,[1,2],-1),road(2,[2,3]),road(3,[4,5]),
  ]},[])
  const east = 'edge-1-1-1', west = 'edge-1-1-0'
  expect(findStreetRoute(g,east,west)?.map(l=>l.length)).toEqual([10])
  expect(findStreetRoute(g,west,east)).toBeUndefined()
  expect(findStreetRoute(g,east,'3')).toBeUndefined()
  expect(findStreetRoute(g,'3','5')).toBeUndefined()
})
