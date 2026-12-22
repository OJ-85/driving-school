import {beforeAll,expect,it} from 'vitest'
import {crossingDraft} from '../src/content/authored-scenario'
import {prepareCollisions} from '../src/sim/collisions'
import {crossingDistance,crossings,vanScreensWalker,walkerOnFarPavement,type CrossingState} from '../src/sim/crossing'
import {crossingExample} from '../src/sim/crossing-example'
import {authoredRecording,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'
import {crossingGuide} from '../src/view/crossing-guide'
import {crossingReplay,type CrossingMoment} from '../src/view/crossing-replay'

beforeAll(prepareCollisions)

it.each(Object.values(crossings.scenarios).map(s=>s.id))('uses the original conditions and leaves room to cross in %s',id=>{
  for(const seed of [0,85,1972,123456,2147483647]) {
    const source=newRecording(seed,id)
    source.inputs.push({...neutral,gas:true})
    const original=structuredClone(source)
    const demo=crossingExample(source)!
    const frames=reconstruct(demo) as CrossingState[]
    expect(source).toEqual(original)
    expect(frames[0]).toEqual(startRecording(source))
    const end=frames.at(-1)!
    expect(end).toMatchObject({outcome:'finished',events:[]})
    expect(frames.every(frame=>!frame.waitingForCar)).toBe(true)
    const guide=crossingReplay(frames)!
    const at=(key:CrossingMoment)=>guide.timeline.find(m=>m.key===key)!.tick
    expect(at('lookRight')).toBeLessThan(at('entry'))
    expect(at('pavement')).toBeLessThan(at('entry'))
    expect(walkerOnFarPavement(frames[at('entry')])).toBe(true)
    if(guide.van) {
      expect(guide.blockedLook).toBe(at('lookRight'))
      expect(vanScreensWalker(frames[at('lookRight')])).toBe(true)
      expect(at('visible')).toBeLessThan(at('lookClear'))
      expect(at('lookClear')).toBeLessThan(at('stopped'))
      const clear=frames[at('lookClear')]
      expect(clear.walkerX).toBeGreaterThan(clear.x)
      expect(vanScreensWalker(clear)).toBe(false)
      expect(at('stopped')).toBeLessThan(at('lookStopped'))
      expect(at('lookStopped')).toBeLessThan(at('passed'))
      const recheck=frames[at('lookStopped')]
      expect(recheck).toMatchObject({speed:0,stoppedBeside:true,gaze:'right'})
      expect(crossingDistance(recheck)).toBeGreaterThan(0)
      expect(vanScreensWalker(recheck)).toBe(false)
    } else if(end.glass) {
      expect(at('demisted')).toBeLessThan(frames.findIndex(frame=>frame.speed>0))
    } else if(guide.child) {
      expect(at('brake')).toBeLessThan(at('run'))
      expect(at('run')).toBeLessThan(at('kerb'))
    } else {
      expect(at('approachStop')).toBeLessThan(at('entry'))
      if(guide.season) expect(at('brake')).toBeLessThan(at('frontOn'))
    }
  }
})

it('preserves older simulations and distinguishes the example from the learner in the readout',()=>{
  const source={...newRecording(85,'koivula-stopped-at-crossing'),version:9 as const}
  const demo=crossingExample(source)!
  expect(demo.version).toBe(9)
  expect(demo).toEqual(crossingExample(source))
  const frames=reconstruct(demo) as CrossingState[]
  const last=frames.at(-1)!
  expect(last).toMatchObject({outcome:'finished',events:[]})
  const guide=crossingGuide(frames,'en',demo.inputs,'Yellow car')!
  expect(guide.describe(last).reading).toMatch(/^Yellow car/)
  expect(guide.describe(last).message).toContain('Your result is unchanged')
})

it('does not apply the comparison to custom or unrelated drives',()=>{
  expect(crossingExample(authoredRecording(crossingDraft('screened')))).toBeUndefined()
  expect(crossingExample(newRecording())).toBeUndefined()
})

it('distinguishes a new check beside the van from continuing to hold a glance',()=>{
  const demo=crossingExample(newRecording(85,'koivula-stopped-at-crossing'))!
  const frames=reconstruct(demo)
  const after=crossingReplay(frames)!.timeline.find(m=>m.key==='lookStopped')!
  expect(after.tick).toBeGreaterThan(0)
  const held=reconstruct({...demo,inputs:demo.inputs.map((input,i)=>i>=200 ? {...input,look:1 as const} : input)})
  expect(crossingReplay(held)!.timeline.some(m=>m.key==='lookStopped')).toBe(false)
})
