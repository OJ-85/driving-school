import { beforeAll,describe,expect,it } from 'vitest'
import { clipFrames,clipResult,hazardClips } from '../src/learning/hazard-clips'
import { prepareCollisions } from '../src/sim/collisions'
import { nightRoad } from '../src/sim/night-road'
import { childrenAt } from '../src/sim/school-zone'

beforeAll(prepareCollisions)

describe('timed hazard recognition',() => {
  it.each(hazardClips)('scores the first and last eligible frame of $title on its trimmed clock',clip => {
    const onset = clip.onset-clip.start, last = clip.deadline-clip.start
    expect([onset-1,onset,last,last+1,null].map(tick => clipResult(clip,tick))).toEqual(['early','timely','timely','late','missed'])
    const frames = clipFrames(clip)
    expect(frames[0].tick).toBe(clip.start)
    expect(frames[last+1].tick).toBe(clip.deadline+1)
    expect(frames.at(-1)!.tick).toBe(clip.runs.reduce((ticks,run) => ticks+run.ticks,0))
  })
  it('starts the school cue on the first frame that a child walks toward the road',() => {
    const clip = hazardClips.find(c => c.scenarioId === 'koivula-school-zone')!
    const frames = clipFrames(clip)
    const at = frames[clip.onset-clip.start], before = frames[clip.onset-clip.start-1]
    if (at.world !== 'school' || before.world !== 'school') throw Error('Wrong school scene')
    expect(before.walkingTicks).toBe(0)
    expect(childrenAt(at.walkingTicks,at.children)[0].x).toBeLessThan(before.children[0].x)
  })
  it('shows the priority vehicle in the right-side view before the car enters the junction',() => {
    const clip = hazardClips.find(c => c.scenarioId === 'koivula-right')!
    const frames = clipFrames(clip)
    const at = frames[clip.onset-clip.start]
    if (at.world !== 'street') throw Error('Wrong junction scene')
    expect(at.gaze).toBe('right')
    expect(at.traffic[0].x).toBeGreaterThan(at.x)
    expect(at.traffic[0].direction).toBe(-1)
    expect(frames.at(-1)!.outcome).toBe('collision')
  })
  it('reveals the shoulder pedestrian when the main beams return after the car passes',() => {
    const clip = hazardClips.find(c => c.scenarioId === 'metsatie-night-meeting')!
    const frames = clipFrames(clip)
    const at = frames[clip.onset-clip.start], before = frames[clip.onset-clip.start-1]
    if (at.world !== 'night-road' || before.world !== 'night-road') throw Error('Wrong night scene')
    expect(at.oncomingZ).toBeGreaterThan(at.z)
    expect(before.highBeam).toBe(false)
    expect(at.highBeam).toBe(true)
    expect(at.z-at.walkerZ).toBeGreaterThan(nightRoad.triggers.dippedSight)
    expect(at.z-at.walkerZ).toBeLessThan(nightRoad.triggers.highSight)
  })
})
