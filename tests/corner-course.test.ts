import { beforeAll, expect, it } from 'vitest'
import { corner, cornerRuts, rutCoverage, ruts } from '../src/content/corner-track'
import { courseFile, readCourseScenarios } from '../src/content/course-scenarios'
import { eventsFor } from '../src/learning/assessment'
import { ruttedBendPictures } from '../src/content/theory-rutted-bend-pictures'
import { localizedTheoryQuestion } from '../src/content/theory'
import { theoryPictureUrl } from '../src/content/theory-picture-assets'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { cornerContact, rutContact } from '../src/sim/corner-course'
import { startPractice, stepPractice } from '../src/sim/practice'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function drive(variant: 'cornerDry' | 'cornerSnow' | 'cornerIce' | 'cornerRuts', control: (tick: number) => Input) {
  let s = startPractice(variant)
  const record = newRecording(85, courseFile.scenarios[variant].id)
  while (s.outcome === 'driving' && s.tick < 1200) {
    const input = control(s.tick)
    record.inputs.push(input)
    s = stepPractice(s, input)
  }
  return {s, record}
}

const fast = (t: number): Input => ({...neutral, gas:t%30 < 5, steer:t >= 238 && t < 431 && t%10 < 3 ? 1 : 0})
const prepared = (t: number): Input => ({...neutral, brake:t < 120, gas:t >= 120 && t%30 < 5,
  steer:t >= 326 && t < 630 && t%10 < 6 ? 1 : 0})

it('compares the same fast approach on dry asphalt and ice', () => {
  expect(drive('cornerDry',fast).s.outcome).toBe('finished')
  const {s, record} = drive('cornerIce',fast)
  expect(s).toMatchObject({outcome:'off-route', cornerRun:{edge:'outside'}, eventTick:s.tick})
  expect(eventsFor(s)).toMatchObject([{title:'Kosketus kaarteen ulkoreunaan', tick:s.tick}])
  expect(reconstruct(unpackReplay(packReplay(record))).at(-1)).toEqual(s)
})

it('brakes before the icy bend and replays the entry and exit', () => {
  const {s, record} = drive('cornerIce',prepared)
  expect(s.outcome).toBe('finished')
  expect(eventsFor(s)).toEqual([])
  const entry = s.cornerRun!.entry!
  expect(entry.speedKmh).toBeCloseTo(19,0)
  const frames = reconstruct(unpackReplay(packReplay(record)))
  expect(frames[entry.tick-1]).toMatchObject({cornerRun:{entry:null}})
  expect(frames[entry.tick]).toMatchObject({cornerRun:{entry}})
  expect(frames.at(-1)).toEqual(s)
})

it('blends grip across the rendered packed-snow shoulders on the bend and straights', () => {
  const pose = { x:-corner.radius, z:10, heading:0 }
  expect(rutContact(pose)).toEqual({onFloor:4,grip:1.5})
  expect(rutContact({...pose,x:pose.x + 0.6})).toEqual({onFloor:0,grip:3})
  expect(rutContact({...pose,x:pose.x + (ruts.floorWidth + ruts.shoulderWidth)/2}).grip).toBeCloseTo(2.25)
  expect(rutContact({x:8,z:-corner.radius,heading:Math.PI/2})).toEqual({onFloor:4,grip:1.5})
  const {innerFloor,innerLip} = cornerRuts[0]
  const points = [innerFloor[10],innerFloor[11],innerLip[10],innerLip[11]]
  expect(rutCoverage({x:points.reduce((s,p)=>s+p.x,0)/4,z:points.reduce((s,p)=>s+p.z,0)/4})).toBeCloseTo(0.5)
})

it('brakes farther when the four wheels are in the grooves than on adjacent snow', () => {
  function stopDistance(offset: number) {
    let s = startPractice('cornerRuts')
    const startZ = s.z
    s.x += offset
    s.cornerRun!.ruts = {...rutContact(s),firstChange:null}
    while (s.speed > 0 && s.outcome === 'driving') s = stepPractice(s,{...neutral,brake:true})
    expect(s.speed).toBe(0)
    return startZ - s.z
  }
  expect(stopDistance(0)).toBeGreaterThan(stopDistance(0.6) * 1.8)
})

it('restores a mixed-grip corner and the first change in wheel contact', () => {
  const {s,record} = drive('cornerRuts',prepared)
  expect(s.outcome).toBe('finished')
  expect(eventsFor(s)).toEqual([])
  const tick = s.cornerRun!.ruts!.firstChange!
  const frames = reconstruct(unpackReplay(packReplay(record)))
  expect(frames[tick-1]).toMatchObject({cornerRun:{ruts:{onFloor:4,firstChange:null}}})
  expect(frames[tick]).toMatchObject({cornerRun:{ruts:{onFloor:3,firstChange:tick}}})
  expect(frames.at(-1)).toEqual(s)
  expect(drive('cornerSnow',prepared).s.outcome).toBe('off-route')
  expect(drive('cornerIce',prepared).s.tick).not.toBe(s.tick)
})

it('matches the rutted bend pictures to both recorded approaches and their translated comparisons',()=>{
  const slower=reconstruct(drive('cornerRuts',prepared).record)
  const faster=reconstruct(drive('cornerRuts',fast).record)
  expect(faster.at(-1)).toMatchObject({outcome:'off-route',cornerRun:{edge:'outside'}})
  expect(slower.at(-1)?.outcome).toBe('finished')
  expect(ruttedBendPictures).toHaveLength(12)
  expect(ruttedBendPictures.filter(q=>q.comparison)).toHaveLength(5)
  for(const q of ruttedBendPictures){
    const tick=Number(q.id.split('-').at(-1))
    const frame=(q.id.includes('-fast-') ? faster : slower)[tick]
    expect(frame).toMatchObject({tick,outcome:'driving',world:'course',variant:'cornerRuts'})
    if(tick!==494) expect(q.scene.description+' '+q.prompt).toContain(Math.round(frame.speed*3.6)+' km/h')
    for(const language of ['fi','sv','en'] as const){
      const localized=localizedTheoryQuestion(q,language)
      expect(localized.language).toBe(language)
      const question=localized.question
      if(question.kind!=='picture') throw Error(q.id)
      expect(question.scene.scenarioId).toBe('course-corner-ruts')
      expect(question.correct).toBe(q.correct)
      expect(theoryPictureUrl(q.id,language)).toBeTruthy()
      if(language!=='fi') expect(theoryPictureUrl(q.id,language)).not.toBe(theoryPictureUrl(q.id))
      if(question.comparison){
        const reference=ruttedBendPictures.find(row=>row.id===question.comparison!.reference.id)!
        const translated=localizedTheoryQuestion(reference,language).question
        if(translated.kind!=='picture') throw Error(reference.id)
        expect(question.comparison.reference.description).toBe(translated.scene.description)
      }
    }
  }
  expect(slower[494]).toMatchObject({cornerRun:{ruts:{firstChange:494,onFloor:3}}})
  expect(faster[308]).toMatchObject({cornerRun:{edge:null}})
})

it('checks the full car against both sides of the arc', () => {
  const radial = (r: number) => ({x:-r/Math.sqrt(2), z:-r/Math.sqrt(2), heading:Math.PI/4})
  expect(cornerContact(radial(corner.radius))).toBeNull()
  expect(cornerContact(radial(corner.radius - corner.laneWidth/2 + 0.6))).toBe('inside')
  expect(cornerContact(radial(corner.radius + corner.laneWidth/2 - 0.6))).toBe('outside')
})

it('keeps a stopped car on the approach and rejects invalid corner geometry', () => {
  const s = drive('cornerSnow', () => ({...neutral,brake:true})).s
  expect(s).toMatchObject({outcome:'driving', speed:0, cornerRun:{entry:null, edge:null}})
  const invalid = structuredClone(courseFile)
  invalid.map.corner.radius = -5
  expect(() => readCourseScenarios(invalid,new Set())).toThrow('map.corner')
  const overlapping = structuredClone(courseFile)
  overlapping.map.ruts.floorWidth = overlapping.map.ruts.spacing
  expect(() => readCourseScenarios(overlapping,new Set())).toThrow('map.ruts')
})
