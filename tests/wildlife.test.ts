import {describe,expect,it} from 'vitest'
import {readRoadScenarios} from '../src/content/road-scenarios'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {nightRoad,startNight,stepNight,type Species} from '../src/sim/night-road'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'
import {debugTraffic} from '../src/view/debug-traffic'

function drive(species: Species, brake: boolean, report: boolean) {
  const record = newRecording(3720,nightRoad.scenarios[species].id)
  let state = startRecording(record)
  while (state.outcome === 'driving') {
    if (state.world !== 'night-road' || !state.animal) throw Error('Expected wildlife encounter')
    const distance = state.z-state.animal.z
    const wait = brake && distance < 33 && state.animal.clearedAt === null
    const input = {...neutral,brake:wait,gas:!wait,spotHazard:report && state.spottedTick === null && distance <= 44}
    record.inputs.push(input)
    state = advanceSession(state,input, 12)
  }
  if (state.world !== 'night-road' || !state.animal) throw Error('Expected wildlife replay')
  return {state,record}
}

describe.each(['moose','deer','reindeer'] as const)('Metsätie %s',species => {
  it('can stop, wait and finish cleanly, with matching saved review frames', () => {
    const {state,record} = drive(species,true,true)
    expect(state.outcome).toBe('finished')
    expect(state.events).toEqual([])
    expect(assess(state).scores.some(row => row.grade === 5)).toBe(true)
    const frames = reconstruct(unpackReplay(packReplay(record)))
    expect(frames.at(-1)).toEqual(state)
    expect(frames[state.spottedTick!]).toMatchObject({spottedTick:state.spottedTick})
    expect(frames[state.animal!.clearedAt!-1]).toMatchObject({animal:{clearedAt:null}})
    expect(frames.some(s => s.speed === 0)).toBe(true)
  })
  it('distinguishes an unreported animal from an actual collision even after a sighting', () => {
    const {state:missed} = drive(species,true,false)
    expect(missed.outcome).toBe('finished')
    expect(missed.events.map(e => e.rule)).toEqual(['animalMissed'])
    const {state:hit} = drive(species,false,true)
    expect(hit.outcome).toBe('collision')
    expect(hit.events).toEqual([{tick:hit.tick,rule:'animalContact'}])
    const report = assess(hit)
    expect(report.scores.some(row => row.grade === 1)).toBe(true)
    for (const [language,title] of [['sv','Kollision med djuret'],['en','Collision with the animal']] as const) {
      const localized = translateSavedAssessment(report,hit,language)
      expect(localized.events[0]).toMatchObject({title,tick:hit.tick,severity:report.events[0].severity})
      expect(localized.events[0].tip).not.toBe(report.events[0].tip)
      expect(localized.scores.map(row => row.grade)).toEqual(report.scores.map(row => row.grade))
    }
  })
  it('varies position with the recorded seed and rejects averted or out-of-range sightings', () => {
    const start = startNight(species,85)
    expect(start.animal!.z).not.toBe(startNight(species,9321).animal!.z)
    expect(stepNight(start,{...neutral,spotHazard:true,look:-1}).spottedTick).toBeNull()
    expect(stepNight(start,{...neutral,spotHazard:true,highBeam:false}).spottedTick).toBeNull()
    expect(debugTraffic(start)).toHaveLength(1)
    expect(debugTraffic(start)[0].position.x).toBe(start.animal!.x)
  })
})

it('puts the moose on the right, the deer on the left and the reindeer in the driving lane', () => {
  expect(startNight('moose').animal!.x).toBeGreaterThan(nightRoad.map.halfWidth)
  expect(startNight('deer').animal!.x).toBeLessThan(-nightRoad.map.halfWidth)
  expect(Math.abs(startNight('reindeer').animal!.x-nightRoad.spawn.x)).toBeLessThan(0.9)
  const map = structuredClone(nightRoad)
  map.scenarios.reindeer.animal.endX = 0
  expect(() => readRoadScenarios(undefined,undefined,undefined,undefined,undefined,undefined,map)).toThrow('metsatie-reindeer.animal')
})
