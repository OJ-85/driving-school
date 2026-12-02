import { describe,expect,it } from 'vitest'
import { assess } from '../src/learning/assessment'
import { packReplay,unpackReplay } from '../src/learning/history'
import { nightRoad,startNight,stepNight } from '../src/sim/night-road'
import { newRecording,reconstruct,startRecording } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

const nightMeeting = nightRoad.scenarios.meeting
describe('Metsätien pimeä kohtaaminen', () => {
  function run(react: (s:ReturnType<typeof startNight>) => Partial<Input>) {
    const record = newRecording(85,nightMeeting.id)
    let s = startNight()
    while (s.outcome === 'driving') {
      const input = {...neutral,gas:true,...react(s)}
      record.inputs.push(input)
      s = stepNight(s,input)
    }
    return {s,record}
  }
  it('replays a dipped meeting, restored high beams and a sighting after the oncoming car passes', () => {
    const {s,record} = run(frame => {
      const gap = frame.z-frame.oncomingZ
      return { highBeam:gap>100 || gap<0, spotHazard:gap<0 && frame.z-frame.walkerZ<70 }
    })
    expect(s.outcome).toBe('finished')
    expect(s.events).toEqual([])
    expect(s.spottedTick).toBeGreaterThan(0)
    expect(reconstruct(unpackReplay(packReplay(record))).at(-1)).toEqual(s)
    expect(assess(s).scores.filter(row => row.grade === 5)).toHaveLength(2)
  })
  it('rates persistent glare and an unreported pedestrian separately at their event frames', () => {
    const {s,record} = run(() => ({}))
    expect(s.events.map(e => e.rule)).toEqual(['glare','missed'])
    const frames = reconstruct(record)
    for (const event of s.events) expect(frames[event.tick]).toMatchObject({events:expect.arrayContaining([event])})
    expect(s.eventTick).toBe(s.events[0].tick)
  })
  it('rejects premature and averted sightings and distinguishes the two beam ranges', () => {
    const spot = {...neutral,spotHazard:true}
    const start = startNight()
    expect(stepNight(start,spot).spottedTick).toBeNull()
    const near = {...start,z:start.walkerZ+nightRoad.triggers.dippedSight+10}
    expect(stepNight(near,{...spot,highBeam:false}).spottedTick).toBeNull()
    expect(stepNight(near,{...spot,look:-1}).spottedTick).toBeNull()
    expect(stepNight(near,spot).spottedTick).toBe(1)
    expect(stepNight({...near,z:start.walkerZ+20},{...spot,highBeam:false}).spottedTick).toBe(1)
  })
  it('limits version 11 to the new scenario and never rewards a timeout', () => {
    const record = newRecording(85,nightMeeting.id)
    expect(record.version).toBe(11)
    expect(() => startRecording({...record,scenarioId:'koivula-pedestrian'})).toThrow()
    expect(() => startRecording({...record,version:9})).toThrow()
    const end = stepNight({...startNight(),tick:nightRoad.triggers.timeLimitSeconds*60-1},neutral)
    expect(end.outcome).toBe('timeout')
    expect(assess(end).scores.every(row => row.grade === null)).toBe(true)
  })
})
