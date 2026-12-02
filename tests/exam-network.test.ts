import { expect, it, vi } from 'vitest'
import { examFile, readExamNetwork } from '../src/content/exam-scenarios'
import { roadPose, route, streetIndex } from '../src/sim/exam-road'
import { depotOrigin, roadCue, routeVoiceCue, startRoad, stepRoad } from '../src/sim/exam-route'
import { course } from '../src/sim/practice'
import { neutral } from '../src/sim/vehicle'

vi.mock('../src/content/exam-route.json', async original => {
  const {default:source} = await original<{default:typeof examFile}>()
  const file = structuredClone(source)
  const [approach,originalStreet,next] = file.map.streets
  const sideStreet = {...originalStreet,name:'Asematie',length:400,to:'asema',signAt:10,bends:[],
    crosswalks:[{id:'asema',at:100}],stopLines:[230],cue:''}
  const link = {...sideStreet,name:'Koulukuja',length:500,from:'asema',to:next.from,signAt:20,
    crosswalks:[],stopLines:[],cue:'koulukatu'}
  const reverse = {...link,from:next.from,to:approach.to,length:80}
  // The original one-edge connection is longer than the two-edge route via the station.
  file.map.streets = [...file.map.streets.reverse(),reverse,link,sideStreet]
  file.scenarios.standard.traffic.pedestrians[1].crosswalk = 'asema'
  return {default:file}
})

it('follows the shortest directed route and places street signs, encounters and parking along it', () => {
  expect(route.streets.map(s => [s.name,s.at])).toEqual([
    ['Koivukatu',0],['Asematie',1290],['Koulukuja',1700],['Koulukatu',2220],
    ['Puistotie',3500],['Rantatie',4800],['Varikkokatu',6240],
  ])
  expect(route.crosswalks).toEqual([35,1380,4370])
  expect(route.stopLines).toEqual([1510,5940])
  expect(route.schoolGate).toBe(2620)
  expect(route.finish).toBe(7160)
  expect(depotOrigin).toBe(route.finish+course.stopBay.z)
  const start = startRoad()
  expect(start.walkers.map(w => w.at)).toEqual(route.crosswalks)
  expect(roadCue({...start,distance:1200})).toContain('Seuraavana Asematie.')
  expect(routeVoiceCue({...start,distance:1550})).toBe('koulukatu')
  expect(streetIndex(1699.99)).toBe(1)
  expect(streetIndex(1700)).toBe(2)
  expect(stepRoad({...start,distance:1507},neutral).stopsMade).toEqual([1510])
  expect(roadPose(1380).heading).toBeCloseTo(34*Math.PI/180)
  expect(stepRoad({...start,distance:7160},neutral).parking?.z).toBe(course.stopBay.z)
})

it('rejects unreachable or reversed connections and duplicate crossing references', () => {
  for (const edit of [
    (map: typeof examFile.map) => {map.destination='unreachable'},
    (map: typeof examFile.map) => {const old=map.origin; map.origin=map.destination; map.destination=old},
  ]) {
    const map = structuredClone(examFile.map)
    edit(map)
    expect(() => readExamNetwork(map)).toThrow('map.destination')
  }
  const map = structuredClone(examFile.map)
  map.streets.find(s => s.name==='Asematie')!.crosswalks[0].id = 'koivu'
  expect(() => readExamNetwork(map)).toThrow('map.crosswalks')
})
