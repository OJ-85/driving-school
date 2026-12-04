import { beforeAll,describe,expect,it } from 'vitest'
import { clipFrames,clipResult,hazardClips } from '../src/learning/hazard-clips'
import { prepareCollisions } from '../src/sim/collisions'
import { railway, trainBody, trainPhase } from '../src/sim/railway'
import { nightRoad } from '../src/sim/night-road'
import { crossingRoad } from '../src/content/road-scenarios'
import { childrenAt } from '../src/sim/school-zone'
import { lightsAt, lineZ } from '../src/sim/intersection'
import { roadworks } from '../src/sim/roadworks'
import { narrowStreet } from '../src/sim/narrow-street'
import { ambulanceBody, ambulanceCleared } from '../src/sim/emergency-vehicle'
import { tramHalfLength } from '../src/content/tram-road'

beforeAll(prepareCollisions)

function cueFrames(id: string) {
  const clip = hazardClips.find(entry => entry.id === id)!
  const frames = clipFrames(clip), index = clip.onset - clip.start
  return {before:frames[index-1], at:frames[index], end:frames.at(-1)!}
}

describe('timed hazard recognition',() => {
  it('times the ambulance entering the learner’s lane while the learner waits for the full body to pass',() => {
    const {before,at,end} = cueFrames('koivukatu-ambulanssi')
    if (before.world !== 'street' || at.world !== 'street' || end.world !== 'street') throw Error('Expected Koivukatu')
    expect(at.traffic[0].ambulance).toBe(true)
    expect(before.traffic[0].x+ambulanceBody.y).toBeLessThan(0)
    expect(at.traffic[0].x+ambulanceBody.y).toBeGreaterThanOrEqual(0)
    expect(at.speed).toBe(0)
    expect(at.z-2.2).toBeGreaterThan(lineZ)
    expect(ambulanceCleared(at.traffic[0],at.x)).toBe(false)
    expect(ambulanceCleared(end.traffic[0],end.x)).toBe(true)
    expect(end.z).toBe(at.z)
    expect(end.events).toEqual([])
  })
  it('dates the green-to-amber change before the driver brakes and stops behind the line',() => {
    const {before,at,end} = cueFrames('koivukatu-keltainen')
    if (before.world !== 'street' || at.world !== 'street' || end.world !== 'street') throw Error('Expected Koivukatu')
    expect(lightsAt(before.junction,before.tick)?.player).toBe('green')
    expect(lightsAt(at.junction,at.tick)?.player).toBe('amber')
    expect(at.speed).toBeGreaterThan(0)
    expect(at.brake).toBe(0)
    expect(at.amberCommitted).toBe(false)
    expect(end.speed).toBe(0)
    expect(end.z-2.2).toBeGreaterThan(lineZ)
    expect(end.events).toEqual([])
  })
  it('marks the oncoming car reaching the nearest parked bumper and leaves the approaching car a clear lane',() => {
    const {before,at,end} = cueFrames('pihlajakatu-kavennus')
    if (before.world !== 'narrow-street' || at.world !== 'narrow-street' || end.world !== 'narrow-street') throw Error('Expected Pihlajakatu')
    const row = narrowStreet.map.parkedZ, nearestBumper = Math.max(...row)+2.2
    expect(before.oncomingZ+2.2).toBeLessThan(nearestBumper)
    expect(at.oncomingZ+2.2).toBeGreaterThanOrEqual(nearestBumper)
    expect(end.speed).toBe(0)
    expect(end.z-2.2).toBeGreaterThan(Math.max(...row)+2.2)
    expect(end.oncomingZ-2.2).toBeGreaterThan(end.z+2.2)
    expect(end.events).toEqual([])
  })
  it('keeps the driver stopped between the oncoming car passing and the controller giving permission',() => {
    const {before,at,end} = cueFrames('siltatie-ajolupa')
    if (before.world !== 'roadworks' || at.world !== 'roadworks' || end.world !== 'roadworks') throw Error('Expected Siltatie')
    expect(before.released).toBe(false)
    expect(before.oncomingZ-2.2).toBeGreaterThan(before.z+2.2)
    expect(at.released).toBe(true)
    expect(at.speed).toBe(0)
    expect(at.z-2.2).toBeGreaterThan(roadworks.map.controllerZ)
    expect(end.z).toBe(at.z)
    expect(end.events).toEqual([])
  })
  it('turns the view from the clear side to the approaching train, then stops before the track',() => {
    const {before,at,end} = cueFrames('ratatie-oikealta')
    if (at.world !== 'railway' || end.world !== 'railway') throw Error('Expected Ratatie')
    expect([before.gaze,at.gaze,at.train?.direction]).toEqual(['left','right',-1])
    expect(trainPhase(at.train)).toBe('approach')
    expect(at.brake).toBe(0)
    expect(end.speed).toBe(0)
    expect(end.z-2.2).toBeGreaterThan(railway.map.crossbuckZ)
    expect(end.events).toEqual([])
  })
  it('dates the cab passing the far verge while the remaining train still occupies the crossing',() => {
    const {before,at,end} = cueFrames('ratatie-vaunut')
    if (before.world !== 'railway' || at.world !== 'railway' || end.world !== 'railway') throw Error('Expected Ratatie')
    expect(before.train!.x+trainBody.y).toBeLessThanOrEqual(railway.map.halfWidth)
    expect(at.train!.x+trainBody.y).toBeGreaterThan(railway.map.halfWidth)
    expect(trainPhase(at.train)).toBe('on-road')
    expect(trainPhase(end.train)).toBe('clear')
    expect([at.speed,end.z,end.events]).toEqual([0,at.z,[]])
  })
  it('starts the arrival cue as the bus leaves its straight approach for the bay',() => {
    const {before,at,end} = cueFrames('torikatu-pysakille')
    if (before.world !== 'bus-stop' || at.world !== 'bus-stop' || end.world !== 'bus-stop') throw Error('Expected Torikatu')
    expect(before.busHeading).toBe(0)
    expect(at.busHeading).toBeGreaterThan(0)
    expect(at.busX).toBeGreaterThan(before.busX)
    expect(end.busX).toBeGreaterThan(at.busX+2)
    expect(end.speed).toBeLessThan(at.speed)
    expect(end.events).toEqual([])
  })
  it('marks the first lit departure signal before the bus moves and gives it space',() => {
    const {before,at,end} = cueFrames('torikatu-pysakilta')
    if (before.world !== 'bus-stop' || at.world !== 'bus-stop' || end.world !== 'bus-stop') throw Error('Expected Torikatu')
    expect(before.phase).toBe('indicating')
    expect(before.tick % 40).toBe(39)
    expect(at.phase).toBe('indicating')
    expect(at.phaseTick).toBeGreaterThanOrEqual(at.tick-20)
    expect(at.tick % 40).toBe(0)
    expect(at.busSpeed).toBe(0)
    expect(end.phase).toBe('leaving')
    expect(end.busX).toBeLessThan(at.busX)
    expect(end.speed).toBe(0)
    expect(end.events).toEqual([])
  })
  it('marks the tram entering the near lane while the learner waits until the rear clears the car',() => {
    const {before,at,end} = cueFrames('lehmustie-kiskot')
    if (before.world !== 'street' || at.world !== 'street' || end.world !== 'street') throw Error('Expected Koivukatu')
    expect(before.tram!.x+tramHalfLength).toBeLessThan(0)
    expect(at.tram!.x+tramHalfLength).toBeGreaterThanOrEqual(0)
    expect(end.tram!.x-tramHalfLength).toBeGreaterThan(end.x+0.9)
    expect(at.speed).toBe(0)
    expect(end.z).toBe(at.z)
    expect(end.events).toEqual([])
  })
  it('aligns the running-child cue with the first step and a yielding source drive', () => {
    const { before, at, end } = cueFrames('koivukatu-juokseva-lapsi')
    if (before.world !== 'crossing' || at.world !== 'crossing' || end.world !== 'crossing') throw Error('Expected crossing')
    expect(before.runStartedAt).toBeNull()
    expect(at.runStartedAt).toBe(at.tick)
    expect(at.walkerX).toBeLessThan(before.walkerX)
    expect(end.speed).toBe(0)
    expect(end.events).toEqual([])
  })
  it('marks the deer reaching the centre line from the left after the driver stops',() => {
    const {before,at,end} = cueFrames('metsatie-peura')
    if (before.world !== 'night-road' || at.world !== 'night-road' || end.world !== 'night-road') throw Error('Expected Metsätie')
    expect(before.animal!.x).toBeLessThan(0)
    expect(at.animal!.x).toBeGreaterThanOrEqual(0)
    expect(at.speed).toBe(0)
    expect(end.z).toBe(at.z)
    expect(end.animal!.x).toBeGreaterThan(nightRoad.map.halfWidth)
    expect(end.events).toEqual([])
  })
  it('starts the reindeer cue on its first step while the driver is already braking',() => {
    const {before,at,end} = cueFrames('metsatie-poro')
    if (before.world !== 'night-road' || at.world !== 'night-road' || end.world !== 'night-road') throw Error('Expected Metsätie')
    expect(before.animal!.startedAt).toBeNull()
    expect(before.brake).toBeGreaterThan(0)
    expect(at.animal!.startedAt).toBe(at.tick)
    expect(at.animal!.x).toBeLessThan(before.animal!.x)
    expect(end.speed).toBe(0)
    expect(end.z-2.2).toBeGreaterThan(end.animal!.z)
    expect(end.animal!.clearedAt).not.toBeNull()
    expect(end.events).toEqual([])
  })
  it('starts the moose cue at its first step from the shoulder and shows the driver stopping short', () => {
    const {before,at,end} = cueFrames('metsatie-hirvi-1')
    if (before.world !== 'night-road' || at.world !== 'night-road' || end.world !== 'night-road') throw Error('Expected Metsätie')
    expect(before.animal?.startedAt).toBeNull()
    expect(at.animal?.startedAt).toBe(at.tick)
    expect(at.animal!.x).toBeLessThan(before.animal!.x)
    expect(at.brake).toBe(0)
    expect(end.speed).toBe(0)
    expect(end.z-2.2).toBeGreaterThan(end.animal!.z)
    expect(end.animal!.clearedAt).not.toBeNull()
    expect(end.events).toEqual([])
  })
  it('shows the unsignaled turn at its source tick, followed by a safe stop', () => {
    const {before, at, end} = cueFrames('koivukatu-vilkuton')
    if (before.world !== 'street' || at.world !== 'street' || end.world !== 'street') throw Error('Expected Koivukatu')
    expect(before.turner?.heading).toBe(Math.PI)
    expect(at.turner?.turnStartedAt).toBe(at.tick)
    expect(at.turner!.heading).toBeLessThan(Math.PI)
    expect(at.brake).toBe(0)
    expect(end.speed).toBe(0)
    expect(end.turner!.x).toBeGreaterThan(end.x + 3.2)
    expect(end.events).toEqual([])
  })
  it('places the brake-light cue at the first deceleration and records a safe response', () => {
    const {before, at, end} = cueFrames('peltotie-jarrutus-1')
    if (before.world !== 'overtaking' || at.world !== 'overtaking' || end.world !== 'overtaking') throw Error('Expected Peltotie')
    expect(before.lead.braking).toBe(false)
    expect(at.lead.braking).toBe(true)
    expect(at.lead.speed).toBeLessThan(before.lead.speed)
    expect(end.speed).toBe(0)
    expect(end.lead.speed).toBe(0)
    expect(end.events).toEqual([])
  })
  it.each(hazardClips)('scores the first and last eligible frame of $title on its trimmed clock',clip => {
    const onset = clip.onset-clip.start, last = clip.deadline-clip.start
    expect([onset-1,onset,last,last+1,null].map(tick => clipResult(clip,tick))).toEqual(['early','timely','timely','late','missed'])
    const frames = clipFrames(clip)
    expect(frames[0].tick).toBe(clip.start)
    expect(frames[last+1].tick).toBe(clip.deadline+1)
    expect(frames.at(-1)!.tick).toBe(clip.runs.reduce((ticks,run) => ticks+run.ticks,0))
  })
  it('starts the dusk cue as the pedestrian crosses the kerb and the driver is already braking',() => {
    const {before,at,end} = cueFrames('suojatie-ilta-1')
    if (before.world !== 'crossing' || at.world !== 'crossing') throw Error('Wrong crossing')
    expect(before.walkerX).toBeGreaterThan(crossingRoad.open.right)
    expect(at.walkerX).toBeLessThanOrEqual(crossingRoad.open.right)
    expect(at.brake).toBeGreaterThan(0)
    expect(end.speed).toBe(0)
    expect(end.z-2.2).toBeGreaterThan(crossingRoad.edge)
  })
  it('stops beside the van while the screened pedestrian continues across the learner’s lane',() => {
    const {at,end} = cueFrames('suojatie-pakettiauto-1')
    if (at.world !== 'crossing' || end.world !== 'crossing') throw Error('Wrong crossing')
    expect(at.walkerX).toBeGreaterThan(crossingRoad.open.right)
    expect(end.stoppedBeside).toBe(true)
    expect(end.speed).toBe(0)
    expect(end.walkerX).toBeLessThan(crossingRoad.open.right)
    expect(end.events).toHaveLength(0)
  })
  it('shows the moving cyclist alongside the stopped car when the driver looks right',() => {
    const {before,at,end} = cueFrames('lehmustie-oikea-1')
    if (at.world !== 'cycle-turn' || end.world !== 'cycle-turn') throw Error('Wrong turn')
    expect([before.gaze,at.gaze,at.signal,at.speed]).toEqual(['forward','right','right',0])
    expect(Math.abs(at.z-at.cyclistZ)).toBeLessThan(2.2)
    expect(end.cyclistZ).toBeLessThan(at.cyclistZ)
    expect(end.yielding).toBe(false)
  })
  it('returns to the approaching second car after the lead car passes the waiting driver',() => {
    const {before,at} = cueFrames('lehmustie-vasen-1')
    if (at.world !== 'left-turn') throw Error('Wrong turn')
    expect([before.gaze,at.gaze,at.signal,at.speed]).toEqual(['left','forward','left',0])
    expect(at.traffic[0].z-2.2).toBeGreaterThan(at.z+2.2)
    expect(at.traffic[1].z+2.2).toBeLessThan(at.z-2.2)
    expect(at.traffic[1].speed).toBeGreaterThan(0)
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
