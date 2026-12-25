import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { applyOverrides, extractAreaSource, importArea, inheritLimits, laneProfile, readAreas, stationCorridor } from '../scripts/import-helsinki.mjs'
import { streetSummary } from '../src/view/kamppi-map'

const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const packed = read('kamppi-v1.osm.json.gz')
const source = JSON.parse(gunzipSync(packed))

it('pins the Kamppi–Mannerheimintie response',()=>{
  const areas = readAreas()
  const kamppi = areas.find(a => a.id === 'kamppi')
  expect(source.bounds).toEqual(kamppi.bounds)
  expect(kamppi.responseSha256).toMatch(/^[0-9a-f]{64}$/)
})

it('rebuilds the Kamppi network and validation report byte for byte without the OSM API',()=>{
  expect(createHash('sha256').update(packed).digest('hex')).toBe('4b3e3b8167fed2b93f4ac33590095b11a2308d3bb157fb6f7bae05da4a2ca0f4')
  const overrides = JSON.parse(read('kamppi-v1-overrides.json'))
  const {map,report} = importArea(structuredClone(source),'kamppi-v1',overrides)
  expect(JSON.stringify(map)+'\n').toBe(read('kamppi-v1.json').toString())
  expect(JSON.stringify(stationCorridor(map))+'\n').toBe(read('kamppi-station-v1.json').toString())
  expect(JSON.stringify(report,null,1)+'\n').toBe(read('kamppi-v1-report.json').toString())
  expect(map.width).toBeCloseTo(885.01)
  expect(map.height).toBeCloseTo(722.77)
  // Every coordinate the map refers to is present.
  const ids = [...map.roads,...map.tram].flatMap(w => w.nodes).concat(map.controls.map(c => c.id))
  expect(ids.every(id => map.nodes[id])).toBe(true)
})

it('keeps lanes, lane arrows, trams, signals, stops and turn restrictions of the city centre',()=>{
  const {map} = importArea(source,'kamppi-v1')
  const manski = map.roads.filter(r => r.name === 'Mannerheimintie')
  expect(manski.length).toBeGreaterThan(20)
  expect(manski.every(r => r.sv === 'Mannerheimvägen')).toBe(true)
  expect(manski.some(r => r.forward?.turn?.includes('left'))).toBe(true)
  expect(map.roads.some(r => r.forward?.tram?.includes(true) || r.backward?.tram?.includes(true))).toBe(true)
  expect(map.tram.length).toBeGreaterThan(50)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(20)
  expect(map.stops.some(s => s.kind === 'tram' && s.name)).toBe(true)
  expect(map.turns.some(t => t.restriction === 'no_left_turn')).toBe(true)
  expect(map.buildings.length).toBeGreaterThan(200)
  expect(streetSummary(map,'Mannerheimintie','fi').join(' ')).toMatch(/Liikennevaloja [1-9]/)
  // Trams run on their own track on Mannerheimintie but share the traffic lane on Bulevardi.
  expect(streetSummary(map,'Mannerheimintie','fi')).not.toContain('Raitiovaunu ajokaistalla')
  expect(streetSummary(map,'Bulevardi','fi')).toContain('Raitiovaunu ajokaistalla')
})

it('splits lanes per direction and reports tags that do not add up',()=>{
  expect(laneProfile({oneway:'yes',lanes:'3','turn:lanes':'left|through|through;right'})).toMatchObject({direction:1,
    forward:{lanes:3,turn:['left','through','through;right'],bus:0},backward:null,issues:[]})
  expect(laneProfile({oneway:'-1',lanes:'2','lanes:bus':'1'})).toMatchObject({direction:-1,forward:null,backward:{lanes:2,bus:1}})
  expect(laneProfile({lanes:'4','tram:lanes:forward':'no|designated'})).toMatchObject({direction:0,
    forward:{lanes:2,tram:[false,true]},backward:{lanes:2,tram:null},issues:[]})
  expect(laneProfile({lanes:'1'})).toMatchObject({shared:true,forward:{lanes:1},backward:{lanes:1},issues:[]})
  expect(laneProfile({})).toMatchObject({estimated:true,forward:{lanes:1},backward:{lanes:1}})
  expect(laneProfile({lanes:'3'}).issues).toEqual(['odd lanes=3 without lanes:forward/backward'])
  expect(laneProfile({lanes:'3','lanes:forward':'1','lanes:backward':'1'}).issues).toEqual(['lanes=3 but forward 1 + backward 1'])
  expect(laneProfile({oneway:'yes',lanes:'2','turn:lanes':'left'}).issues).toEqual(['turn:lanes forward has 1 entries for 2 lanes'])
  expect(()=>laneProfile({oneway:'alternating'})).toThrow('Unsupported oneway')
})

it('keeps only the tags and elements the network needs from an API response',()=>{
  const bounds = {minlat:0,minlon:0,maxlat:1,maxlon:1}
  const node = (id,tags) => ({type:'node',id,version:1,lat:0.5,lon:0.5,user:'unused',...(tags ? {tags} : {})})
  const raw = {bounds,elements:[node(1,{highway:'traffic_signals',note:'unused'}),node(2),node(3,{highway:'bus_stop',name:'Pysäkki'}),
    node(4,{amenity:'cafe'}),
    {type:'way',id:10,version:2,nodes:[1,2],tags:{highway:'secondary',lanes:'2',surface:'asphalt',name:'Katu'}},
    {type:'way',id:11,version:1,nodes:[2,4],tags:{highway:'footway'}},
    {type:'relation',id:20,version:1,members:[{type:'way',ref:10,role:'from'},{type:'node',ref:2,role:'via'},{type:'way',ref:10,role:'to'}],
      tags:{type:'restriction',restriction:'no_u_turn',note:'unused'}}]}
  const area = extractAreaSource(raw)
  expect(area.elements.map(e => e.type+e.id)).toEqual(['node1','node2','node3','way10','relation20'])
  expect(area.elements[0].tags).toEqual({highway:'traffic_signals'})
  expect(area.elements[3].tags).toEqual({highway:'secondary',lanes:'2',name:'Katu'})
  const {map,report} = importArea(area,'test-v1')
  expect(map.controls).toEqual([{id:1,kind:'signals'}])
  expect(map.stops).toMatchObject([{id:3,kind:'bus',name:'Pysäkki'}])
  expect(map.turns).toEqual([{id:20,restriction:'no_u_turn',from:10,via:{node:2},to:10}])
  expect(report.missingLimit).toEqual([10])
})

it('imports light rail as tram tracks and stops, without depot yards and tunnels',()=>{
  const bounds = {minlat:0,minlon:0,maxlat:1,maxlon:1}
  const node = (id,tags) => ({type:'node',id,version:1,lat:0.5,lon:0.5,...(tags ? {tags} : {})})
  const rail = (id,tags) => ({type:'way',id,version:1,nodes:[1,2],tags:{railway:'light_rail',gauge:'1000',...tags}})
  const raw = {bounds,elements:[node(1),node(2),node(3,{railway:'station',light_rail:'yes',public_transport:'station',name:'Viikki'}),
    node(4,{railway:'station',subway:'yes',name:'Metro'}),
    rail(10),rail(11,{bridge:'yes'}),rail(12,{service:'yard'}),rail(13,{tunnel:'yes'}),{...rail(14),tags:{railway:'tram'}},{...rail(15),tags:{railway:'subway'}}]}
  const {map} = importArea(extractAreaSource(raw),'test-v1')
  expect(map.tram.map(w => w.id)).toEqual([10,11,14])
  expect(map.stops.map(s => [s.id,s.kind,s.name])).toEqual([[3,'tram','Viikki']])
})

it('applies checked tag overrides and fills a missing limit only from agreeing neighbours on the same street',()=>{
  const ways = new Map([[1,{id:1,tags:{highway:'residential',lanes:'3',note:'x'}}]])
  expect(applyOverrides(ways,{ways:{1:{tags:{'lanes:forward':'2',note:null},reason:'test'}}})).toEqual([1])
  expect(ways.get(1).tags).toEqual({highway:'residential',lanes:'3','lanes:forward':'2'})
  expect(()=>applyOverrides(ways,{ways:{9:{tags:{}}}})).toThrow('outside the extract')
  const road = (id,nodes,name,limit) => ({id,nodes,name,limit})
  const roads = [road(1,[1,2],'Katu','30'),road(2,[2,3],'Katu',null),road(3,[3,4],'Katu',null),
    road(4,[5,6],'Tie','30'),road(5,[6,7],'Tie',null),road(6,[7,8],'Tie','40'),road(7,[2,9],null,null)]
  expect(inheritLimits(roads)).toEqual([2,3])
  expect(roads.map(r => r.limit)).toEqual(['30','30','30','30',null,'40',null])
  expect(roads[1].limitInherited).toBe(true)
})
