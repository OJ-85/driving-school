import {beforeAll,expect,it} from 'vitest'
import {roundaboutDraft} from '../src/content/authored-scenario'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {busLaneStage,laneApproach,laneChange,laneChangeConflict,lanePreparation,laneSpacing,startLaneChange,type LaneChangeState} from '../src/sim/lane-change'
import {laneChangeExample} from '../src/sim/lane-change-example'
import {authoredRecording,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'
import {laneChangeGuide} from '../src/view/lane-change-guide'

beforeAll(prepareCollisions)

it.each(Object.values(laneChange.scenarios))('compares $id using the recorded traffic and the live gap checks',variant=>{
  for (const seed of [0,85,1972,123456,2147483647]) {
    const source=newRecording(seed,variant.id)
    source.inputs.push({...neutral,gas:true})
    const saved=structuredClone(source)
    const demo=laneChangeExample(source)!
    expect(source).toEqual(saved)
    const frames=reconstruct(unpackReplay(packReplay(demo))) as LaneChangeState[]
    expect(frames[0]).toEqual(startRecording(source))
    const last=frames.at(-1)!
    expect(last).toMatchObject({outcome:'finished',phase:'settled',events:[],signal:'off'})
    expect(frames.every(f=>!f.trafficBraking && !f.rearAmbulance?.braking && f.trafficSpeed===f.trafficCruise)).toBe(true)
    const guide=laneChangeGuide(frames,'en','Yellow car')!
    const at=(key:string)=>{
      const marker=[...guide.checks,...guide.timeline].find(m=>m.key.startsWith(key+'-'))
      if (!marker || !('tick' in marker)) throw Error('Missing moment '+key)
      return marker.tick
    }
    const order=['firstMirror','adjacent-ahead','mirror','signal','shoulder','start','settled'].map(at)
    expect(order.every((tick,i)=>!i || tick>order[i-1])).toBe(true)
    const ahead=at('adjacent-ahead'),start=at('start'),settled=at('settled')
    expect(laneSpacing(frames[ahead-1]).position).toBe('alongside')
    expect(laneSpacing(frames[ahead]).position).toBe('ahead')
    expect(guide.describe(frames[ahead]).message).toContain('still too short')
    expect(guide.describe(frames[ahead]).reading).toContain('cm ahead')
    expect(frames[at('firstMirror')].gaze).toBe('mirror-'+last.target)
    expect(frames[at('mirror')].gaze).toBe('mirror-'+last.target)
    expect(frames[at('shoulder')].gaze).toBe('shoulder-'+last.target)
    expect(lanePreparation(frames[start])).toEqual({mirror:true,shoulder:true,signal:true})
    expect(laneChangeConflict(frames[start])).toBeUndefined()
    expect(laneApproach(frames[start])).toBeUndefined()
    expect(frames.slice(at('signal'),settled).every(f=>f.signal===last.target)).toBe(true)
    expect(guide.describe(last).message).toContain('Your result is unchanged')
    expect(guide.describe(last).reading).toMatch(/^Yellow car/)
    if (last.zipper) {
      expect(at('zipper')).toBeLessThan(start)
      expect(frames.slice(start).every(f=>laneSpacing(f).position==='ahead' &&
        laneSpacing(f,f.zipper!.followerZ).position==='behind')).toBe(true)
    }
    if (last.busLane) {
      expect(busLaneStage(frames[settled])).toBe('before')
      expect(at('bus-active')).toBeLessThan(at('bus-after'))
    }
    if (last.rearAmbulance) {
      expect(at('interior')).toBeLessThan(at('firstMirror'))
      expect(frames[at('interior')].gaze).toBe('mirror-center')
      expect(at('passed')).toBeGreaterThan(settled)
      expect(frames.every(f=>f.rearAmbulance!.speed===f.rearAmbulance!.cruise)).toBe(true)
    }
  }
})

it('projects both body lengths and accounts for the direction of the turn',()=>{
  const state={...startLaneChange(85,laneChange.scenarios.left),z:0}
  for (const sign of [-1,1]) {
    expect(laneSpacing(state,sign*4.4).position).toBe('alongside')
    expect(laneSpacing(state,sign*4.41).position).toBe(sign===1?'behind':'ahead')
    expect(laneSpacing({...state,heading:.15},sign*4.41).position).toBe('alongside')
    expect(laneSpacing(state,sign*4.41,2.85).position).toBe('alongside')
  }
})

it.each([1,2,7,40] as const)('uses the original simulation for version %s',version=>{
  const source={...newRecording(85,laneChange.scenarios.left.id),version}
  const demo=laneChangeExample(source)!
  expect(demo.version).toBe(version)
  expect(demo).toEqual(laneChangeExample(source))
  expect(reconstruct(demo).at(-1)).toMatchObject({outcome:'finished',events:[]})
})

it('excludes unrelated and authored recordings',()=>{
  expect(laneChangeExample(newRecording())).toBeUndefined()
  expect(laneChangeExample(authoredRecording(roundaboutDraft('standard')))).toBeUndefined()
})
