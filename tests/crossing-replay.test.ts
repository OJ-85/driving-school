import {beforeAll,expect,it} from 'vitest'
import {crossingRoad} from '../src/content/road-scenarios'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {crossings,vanSightObstruction,type CrossingState} from '../src/sim/crossing'
import {newRecording,reconstruct} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'
import {crossingGuide} from '../src/view/crossing-guide'
import {crossingPhase,crossingReplay,type CrossingMoment} from '../src/view/crossing-replay'

beforeAll(prepareCollisions)

function drive(id='koivula-pedestrian',go=0,brakeStart=0,demist=false) {
  const record=newRecording(85,id)
  record.inputs=Array.from({length:1100},(_,i)=>({...neutral,
    brake:i>=brakeStart && i<go,gas:i>=go,look:i>=32 && i<48 ? 1 : 0,...(demist && {demister:true}),
  }))
  const frames=reconstruct(unpackReplay(packReplay(record))) as CrossingState[]
  const guide=crossingReplay(frames)!
  const tick=(key:CrossingMoment)=>guide.timeline.find(m=>m.key===key)?.tick
  const phase=(index:number)=>crossingPhase(guide,frames[index])
  return {record,frames,guide,tick,phase}
}

it('keeps contact, a close pass, and a clean crossing distinct in archived drives',()=>{
  const hit=drive()
  expect(hit.tick('kerb')).toBe(108)
  expect(hit.tick('entry')).toBe(205)
  expect(hit.phase(210)).toBe('entry')
  expect(hit.tick('contact')).toBe(211)
  expect(hit.phase(211)).toBe('contact')
  const close=drive('koivula-pedestrian',25)
  expect(close.tick('nearMiss')).toBe(295)
  expect(close.tick('contact')).toBeUndefined()
  expect(close.phase(295)).toBe('nearMiss')
  const old=crossingReplay(reconstruct({...close.record,version:3}))!
  expect(old.timeline.some(m=>m.key==='nearMiss')).toBe(false)
  const clean=drive('koivula-pedestrian',120)
  expect(clean.phase(clean.tick('entry')!)).toBe('entryClear')
  expect(clean.phase(clean.tick('entry')!+10)).toBe('entryClear')
  expect(clean.phase(1099)).toBe('clear')
  expect(clean.tick('pass')).toBeUndefined()
})

it('preserves both van observations and the separate look made while the view was blocked',()=>{
  const {guide,tick,frames,phase}=drive('koivula-stopped-at-crossing',520,320)
  expect(tick('blocked')).toBe(25)
  expect(tick('lookRight')).toBe(33)
  expect(phase(33)).toBe('blocked')
  expect(tick('visible')).toBe(190)
  expect(tick('stopped')).toBe(347)
  expect(tick('pass')).toBeUndefined()
  expect(guide.observations.map(m=>m.key)).toEqual(['blocked','visible','stopped','passed','pavement'])
  expect(phase(1099)).toBe('clear')
  const cargo=crossingRoad.screened.van.cargo
  const boundary=(x:number,z:number)=>Math.max(Math.abs(x-cargo.x)*2/cargo.width,Math.abs(z-cargo.z)*2/cargo.length)
  for(const frame of frames.slice(0,200)) {
    const point=vanSightObstruction(frame)
    if(frame.tick<25 || frame.tick>=190) expect(point).toBeUndefined()
    else expect(boundary(point!.x,point!.z)).toBeCloseTo(1)
  }
})

it('shows a missed stop even if the pedestrian never waited, without duplicating the pass marker',()=>{
  const {tick,phase,guide}=drive('koivula-stopped-at-crossing')
  expect(tick('pass')).toBe(202)
  expect(tick('stopped')).toBeUndefined()
  expect(tick('passed')).toBeUndefined()
  expect(tick('yield')).toBeUndefined()
  expect(guide.observations).toContainEqual({key:'passed',tick:202})
  expect(phase(202)).toBe('pass')
  expect(phase(1099)).toBe('pass')
})

it('records when a walker has to wait as a separate event',()=>{
  const {tick,phase,frames}=drive('koivula-stopped-at-crossing',120,120)
  expect(tick('pass')).toBe(285)
  expect(tick('yield')).toBe(297)
  expect(frames[297].waitingForCar).toBe(true)
  expect(phase(297)).toBe('yield')
})

it('compares braking with the recorded child movement and keeps both controls in sync',()=>{
  const {tick,guide,phase}=drive('koivula-running-child',520)
  expect(guide.observations).toEqual([{tick:1,key:'brake'},{tick:270,key:'run'}])
  expect(tick('kerb')).toBe(307)
  expect(phase(269)).toBe('child')
  expect(phase(270)).toBe('run')
  expect(phase(466)).toBe('pavement')
  expect(phase(1099)).toBe('clear')
})

it('separates moving with misted glass from waiting for the demister',()=>{
  const early=drive('koivula-pedestrian-cold-start')
  expect(early.tick('mist')).toBeDefined()
  expect(early.phase(early.tick('mist')!)).toBe('mist')
  const safe=drive('koivula-pedestrian-cold-start',360,0,true)
  expect(safe.tick('mist')).toBeUndefined()
  expect(safe.tick('demisted')).toBe(270)
  expect(safe.phase(270)).toBe('demisted')
})

it.each(Object.values(crossings.scenarios).map(s=>s.id))('offers localized chronological controls for %s',id=>{
  const {frames,guide}=drive(id)
  expect(guide.timeline.length).toBeGreaterThan(1)
  const ticks=guide.timeline.map(m=>m.tick)
  expect(ticks).toEqual([...ticks].sort((a,b)=>a-b))
  for(const lang of ['fi','sv','en'] as const) {
    const panel=crossingGuide(frames,lang)!
    expect(panel.timeline.map(m=>m.tick)).toEqual(ticks)
    for(const marker of panel.timeline) {
      expect(marker.label.length).toBeGreaterThan(0)
      expect(panel.describe(frames[marker.tick]).message.length).toBeGreaterThan(0)
    }
  }
})

it('leaves other worlds and empty buffers alone',()=>{
  expect(crossingReplay([])).toBeUndefined()
  expect(crossingReplay(reconstruct(newRecording()))).toBeUndefined()
})
