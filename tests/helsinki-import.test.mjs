import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { busStopGeometry, extractBusStops, extractSharedPaths, sharedPathGeometry } from '../scripts/import-helsinki.mjs'
import { extractTramTracks, tramTrackGeometry } from '../scripts/import-helsinki.mjs'
import { churchApproach, crossingGeometry, crossingSignGeometry, drivingNetwork, extractCrossings, extractCrossingSigns, importMap } from '../scripts/import-helsinki.mjs'

const dir = new URL('../data/osm/', import.meta.url)
const packed = readFileSync(new URL('kallio-v1.osm.json.gz',dir))
const source = JSON.parse(gunzipSync(packed))

it('rebuilds the five operating metre-gauge tram ways including tracks crossing the edge of the extract',()=>{
  const tracks=JSON.parse(readFileSync(new URL('kallio-tram-tracks-v1.osm.json',dir)))
  const geometry=tramTrackGeometry(tracks,importMap(source))
  expect(JSON.stringify(geometry)+'\n').toBe(readFileSync(new URL('kallio-tram-tracks-v1.json',dir),'utf8'))
  expect(geometry.tracks.map(t=>t.id)).toEqual([130267483,327275819,327275848,327275881,327275981])
  expect(geometry.tracks.every(t=>t.gauge===1)).toBe(true)
  const nodes=[[-2,0],[2,0],[2,2],[3,3]].map(([lon,lat],i)=>({id:i+1,type:'node',version:2,lon,lat,user:'ignored'}))
  const tram={id:5,type:'way',version:3,tags:{railway:'tram',gauge:'1000'},nodes:[1,2]}
  const raw={bounds:{minlon:-1,maxlon:1,minlat:-1,maxlat:1},elements:[...nodes,tram,{...tram,id:6,nodes:[3,4]},
    {...tram,id:7,tags:{railway:'construction',construction:'tram'}}]}
  expect(extractTramTracks(raw)).toEqual([{id:5,version:3,gauge:'1000',railway:'tram',
    nodes:nodes.slice(0,2).map(({id,version,lat,lon})=>({id,version,lat,lon}))}])
})

it('rebuilds the bus stop from the mapped waiting point and its sidewalk, independently of its stop name',()=>{
  const read=name=>JSON.parse(readFileSync(new URL(name,dir)))
  const stops=read('kallio-bus-stops-v1.osm.json'),[stop]=stops,walk=stop.sidewalk
  expect(stop).toMatchObject({id:12651679830,version:4,tags:{shelter:'no',bench:'no'},sidewalk:{id:30240570,version:11}})
  const platform={type:'node',...walk.nodes.find(n=>n.id===stop.id),tags:{...stop.tags,unrelated:'ignored'},user:'unused'}
  const raw={bounds:source.bounds,elements:[...walk.nodes.filter(n=>n.id!==stop.id).map(n=>({type:'node',...n})),platform,
    {...platform,id:1,lat:0},{...platform,id:2,tags:{...stop.tags,bus:'no'}},
    {...platform,id:3,tags:{highway:'bus_stop',public_transport:'stop_position'}},
    {type:'way',id:walk.id,version:walk.version,nodes:walk.nodes.map(n=>n.id),tags:{footway:'sidewalk',surface:walk.surface}}]}
  expect(extractBusStops(raw)).toEqual(stops)
  const geometry=busStopGeometry(stops,importMap(source))
  expect(JSON.stringify(geometry)+'\n').toBe(readFileSync(new URL('kallio-bus-stops-v1.json',dir),'utf8'))
  expect(geometry.stops).toMatchObject([{point:[82.67,-12.87],street:'Kaarlenkatu',name:'Agricolankatu',road:75731410}])
  const [{point,roadPoint,travel}]=geometry.stops
  expect(Math.hypot(...travel)).toBeCloseTo(1,6)
  expect((point[1]-roadPoint[1])*travel[0]-(point[0]-roadPoint[0])*travel[1]).toBeCloseTo(7.86,2)
})

it('preserves both branches, their common fork and their two connections to mapped roads',()=>{
  const map=importMap(source)
  const paths=JSON.parse(readFileSync(new URL('kallio-shared-paths-v1.osm.json',dir)))
  const [main,branch]=paths.ways
  expect(paths.nodes).toHaveLength(15)
  expect(main).toMatchObject({id:24303954,version:11})
  expect(branch).toMatchObject({id:24304060,version:8})
  expect(main.nodes.filter(id=>branch.nodes.includes(id))).toEqual([263336372])
  const roadNodes=new Set(map.roads.flatMap(r=>r.nodes))
  expect(paths.nodes.filter(n=>roadNodes.has(n.id)).map(n=>n.id)).toEqual([423745761,1525997449])
  expect(map.roads.some(r=>paths.ways.some(w=>w.id===r.id))).toBe(false)
  const geometry=sharedPathGeometry(paths,map)
  expect(JSON.stringify(geometry)+'\n').toBe(readFileSync(new URL('kallio-shared-paths-v1.json',dir),'utf8'))
  for (const [i,way] of paths.ways.entries()) for (const [j,id] of way.nodes.entries())
    if (roadNodes.has(id)) expect(geometry.paths[i].points[j]).toEqual(map.nodes[id])
  const way={...main,type:'way',user:'unused',tags:{...main.tags,unrelated:'unused'}}
  const raw={elements:[...paths.nodes.map(n=>({...n,type:'node',user:'unused'})),way,{...branch,type:'way'},
    {...way,id:99,tags:{...way.tags,segregated:'yes'}},{...way,id:100,tags:{...way.tags,foot:'no'}}]}
  expect(extractSharedPaths(raw)).toEqual(paths)
})

it('rebuilds the versioned Kallio geometry byte for byte without the OSM API', () => {
  expect(createHash('sha256').update(packed).digest('hex')).toBe('f78225e54ebd1830c7374e11ccb27c2d4e10d93d4bd495c7450826b51c738f12')
  const map = importMap(source)
  expect(JSON.stringify(map)+'\n').toBe(readFileSync(new URL('kallio-v1.json',dir),'utf8'))
  expect(map.width).toBeCloseTo(248.79)
  expect(map.height).toBeCloseTo(200.15)
  expect(new Set(map.roads.map(r=>r.name)).size).toBe(8)
  expect(map.roads.filter(r=>r.name === 'Viides linja').map(r=>r.direction)).toEqual([1,1,1])
  expect(map.buildings.find(b=>b.id === 'r6518')).toMatchObject({outer:[expect.any(Array)],inner:[expect.any(Array)]})
  const architecture=JSON.parse(readFileSync(new URL('kallio-buildings-v1.osm.json',dir),'utf8'))
  const block = churchApproach(map,architecture)
  expect(JSON.stringify(drivingNetwork(map,architecture,block))+'\n').toBe(readFileSync(new URL('kallio-drive-network-v1.json',dir),'utf8'))
  expect(JSON.stringify(block)+'\n').toBe(readFileSync(new URL('kallio-church-approach-v1.json',dir),'utf8'))
  expect(block.buildings.some(b=>b.id==='w20013689')).toBe(true)
  expect(block.buildings.every(b=>b.outer.length===1)).toBe(true)
  expect(block.parts.find(p=>p.id===485546770)).toMatchObject({base:60,height:70,roof:'pyramidal'})
})

it('rebuilds mapped crossings from the offline extract and preserves shared streets and construction status',()=>{
  const map=importMap(source)
  const records=JSON.parse(readFileSync(new URL('kallio-crossings-v1.osm.json',dir)))
  const crossings=crossingGeometry(records,map)
  expect(JSON.stringify(crossings)+'\n').toBe(readFileSync(new URL('kallio-crossings-v1.json',dir),'utf8'))
  expect(new Set(crossings.map(c=>c.id)).size).toBe(15)
  expect(crossings.filter(c=>c.marked)).toHaveLength(8)
  expect(crossings.filter(c=>c.construction).map(c=>c.id)).toEqual([431463282,431463290])
  expect(crossings.find(c=>c.id===1525997449)?.roads).toEqual([24786093,37101067])
  expect(crossings.find(c=>c.id===315726910)).toMatchObject({point:[1.01,47.21],axis:[0.80464,0.59377],marked:true,construction:false})
  const node={type:'node',id:10,version:3,tags:{highway:'crossing',crossing:'uncontrolled'}}
  const way={type:'way',id:99,version:1,tags:{highway:'footway'},nodes:[12,10,14]}
  const raw={elements:[node,{...node,id:11},{...node,id:15},way,...[12,14].map(id=>({type:'node',id,lon:id,lat:0}))]}
  const area={nodes:{10:[0,0],11:[55,0],15:[3,3]},width:100,height:90,roads:[{id:1,nodes:[10,11]}]}
  expect(extractCrossings(raw,area)).toMatchObject([{id:10,version:3,markings:null,path:{id:99,neighbours:[{id:12},{id:14}]}}])
})

it('retains all mapped E1 positions and models facing only for a clear nearby crossing',()=>{
  const map=importMap(source)
  const read=name=>JSON.parse(readFileSync(new URL(name,dir)))
  const records=read('kallio-crossing-signs-v1.osm.json')
  const crossings=read('kallio-crossings-v1.json')
  const signs=crossingSignGeometry(records,map,crossings)
  expect(JSON.stringify(signs)+'\n').toBe(readFileSync(new URL('kallio-crossing-signs-v1.json',dir),'utf8'))
  expect(new Set(signs.map(s=>s.id)).size).toBe(22)
  expect(signs.filter(s=>s.yaw!==null)).toHaveLength(16)
  for (const sign of signs) {
    if (sign.crossing===null) { expect(sign.yaw).toBeNull(); continue }
    const crossing=crossings.find(c=>c.id===sign.crossing)
    const [dx,dz]=crossing.axis
    const side=Math.sign((sign.point[0]-crossing.point[0])*dx+(sign.point[1]-crossing.point[1])*dz)
    // The local +Z normal of the artwork points towards the traffic using this verge.
    expect(Math.sin(sign.yaw)).toBeCloseTo(-dz*side,4)
    expect(Math.cos(sign.yaw)).toBeCloseTo(dx*side,4)
  }
  // An off-network path, an ambiguous junction and a pole near the extract edge.
  for (const id of [2434897619,3090471583,3090471590]) expect(signs.find(s=>s.id===id).crossing).toBeNull()
  const node={type:'node',id:10,version:2,...map.origin,tags:{traffic_sign:'FI:511;FI:521'},user:'unused'}
  const raw={bounds:source.bounds,elements:[node,{...node,id:11,lat:0},{...node,id:12,tags:{traffic_sign:'FI:5110'}}]}
  expect(extractCrossingSigns(raw,map)).toEqual({signs:[{id:10,version:2,...map.origin,code:'FI:511'}],candidates:[]})
})

it('joins split outer rings, preserves reverse travel, and rejects broken references', () => {
  const elements = [
    ...[[1,0,0],[2,0,0.001],[3,0.001,0.001]].map(([id,lat,lon])=>({type:'node',id,lat,lon})),
    {type:'way',id:10,nodes:[1,2],tags:{highway:'residential',oneway:'-1'}},
    {type:'way',id:11,nodes:[1,3,2],tags:{}},
    {type:'relation',id:12,members:[10,11].map(ref=>({type:'way',ref,role:'outer'}))},
  ]
  const bounds = {minlat:0,minlon:0,maxlat:0.001,maxlon:0.001}
  const map = importMap({elements,bounds})
  const [ring] = map.buildings[0].outer
  expect(new Set(ring)).toEqual(new Set([1,2,3]))
  expect(ring[0]).toBe(ring.at(-1))
  expect(map.nodes[2][0]).toBeGreaterThan(map.nodes[1][0])
  expect(map.nodes[3][1]).toBeLessThan(map.nodes[2][1])
  expect(map.roads[0]).toMatchObject({direction:-1,nodes:[1,2],limit:null})
  expect(()=>importMap({elements:elements.filter(e=>e.id!==2),bounds})).toThrow('Incomplete OSM way')
})
