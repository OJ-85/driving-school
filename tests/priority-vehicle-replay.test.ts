import {beforeAll,expect,it} from 'vitest'
import {junctionPractice} from '../src/content/junction-practice-text'
import {residentialCueText} from '../src/content/residential-cue-text'
import {packReplay,unpackReplay} from '../src/learning/history'
import {carHalfSize,prepareCollisions} from '../src/sim/collisions'
import {eventsFor} from '../src/learning/assessment'
import {junctions,neutral,start,step,type State} from '../src/sim/intersection'
import {newRecording,reconstruct} from '../src/sim/replay'
import {junctionCue} from '../src/view/exercises'
import {junctionGuide} from '../src/view/junction-guide'
import {junctionMistakeTick} from '../src/view/junction-replay'
import {junctionGap} from '../src/view/junction-measurements'
import {scanned} from './scan'

beforeAll(prepareCollisions)
type Junction='tramCrossing'|'emergency'

function drive(key:Junction,mode:'clean'|'brake'|'contact') {
  const clean=mode==='clean',tram=key==='tramCrossing'
  const record=newRecording(85,junctions[key].id)
  let s=start(85,key)
  while(s.outcome==='driving') {
    const wait=clean && s.tick<(tram ? 600 : 320)
    const gas=!wait && (!clean || s.speed*3.6<28) && (mode!=='contact' || s.tick<(tram ? 100 : 95) || s.tick>280)
    const input=scanned(s.tick,{...neutral,gas,brake:wait})
    s=step(s,input,true,true,true,true)
    record.inputs.push(input)
  }
  const saved=unpackReplay(packReplay(record))
  const frames=reconstruct(saved) as State[]
  expect(frames.at(-1)).toEqual(s)
  return {s,frames,guide:(language:'fi'|'sv'|'en')=>junctionGuide(frames,language,saved.inputs)!}
}

for(const key of ['tramCrossing','emergency'] as const) {
  const tram=key==='tramCrossing'
  const length=tram ? 18 : 5.7,width=tram ? 2.3 : 2.08
  const car=(frame:State)=>frame.tram ?? frame.traffic[0]

  it(key+' shows front and rear passage at the actual footprint and keeps scheduled braking separate',()=>{
    const {s,frames,guide}=drive(key,'clean')
    expect(s.events).toEqual([])
    for(const language of ['fi','sv','en'] as const) {
      const current=guide(language),copy=junctionPractice[language]
      const at=(key:string)=>current.timeline.find(m=>m.key===key)?.tick
      const front=at('vehicle-front')!,rear=at('vehicle-rear')!
      expect(car(frames[front-1]).x+length/2).toBeLessThan(s.x-carHalfSize.x)
      expect(car(frames[front]).x+length/2).toBeGreaterThanOrEqual(s.x-carHalfSize.x)
      expect(car(frames[rear-1]).x-length/2).toBeLessThanOrEqual(s.x+carHalfSize.x)
      expect(car(frames[rear]).x-length/2).toBeGreaterThan(s.x+carHalfSize.x)
      expect(rear).toBeLessThan(at('entry')!)
      expect(current.checks.map(c=>c.tick)).toEqual([1,2])
      expect(current.describe(frames[front-1]).message).toContain(tram ? copy.tramTip : copy.ambulanceTip)
      expect(current.describe(frames[front]).message).toBe(current.describe(frames[rear-1]).message)
      expect(current.describe(frames[rear]).message).not.toBe(current.describe(frames[front]).message)
      expect(at('forced-brake')).toBeUndefined()
      expect(at('impact')).toBeUndefined()
      const keys=(action:string)=>action==='lookLeft' ? 'KeyU' : 'KeyP'
      const missed={...frames[rear],sawLeft:false}
      expect(junctionCue({...frames[rear-1],sawLeft:false},keys,language)).not.toContain('KeyU')
      expect(junctionCue(missed,keys,language)).toContain('KeyU')
      expect(junctionCue(missed,keys,language,false)).toBe(residentialCueText[language][tram?'tramClear':'ambulanceClear'])
      if(s.tram) {
        expect(at('platform')).toBe(s.tram.arrivedAt)
        const arrival=frames[at('platform')!]
        expect(current.describe(arrival).reading).toContain('0 km/h')
        expect(current.describe(arrival).message).toContain({fi:'pysäkille',sv:'hållplatsen',en:'scheduled stop'}[language])
        expect(current.describe(frames[arrival.tick+s.tram.dwellTicks]).message).not.toBe(current.describe(arrival).message)
      } else expect(at('platform')).toBeUndefined()
    }
  })

  it.each(['brake','contact'] as const)(key+' keeps measured gaps and reported %s times aligned',mode=>{
    const {s,frames,guide}=drive(key,mode)
    const forced=s.events.find(e=>e.rule===(tram?'tramYield':'emergencyYield'))!
    expect(junctionMistakeTick({...s,events:[{tick:1,rule:'scan'},...s.events]})).toBe(forced.tick)
    if(mode==='contact') expect(junctionMistakeTick(s,forced.tick)).toBe(s.tick)
    expect(car(frames[forced.tick-1]).yielding).toBe(false)
    expect(car(frames[forced.tick]).yielding).toBe(true)
    for(const frame of frames) {
      const other=car(frame)
      const dx=Math.max(0,Math.abs(frame.x-other.x)-length/2-carHalfSize.x)
      const dz=Math.max(0,Math.abs(frame.z-other.z)-width/2-carHalfSize.y)
      expect(junctionGap(frame,other).distance).toBeCloseTo(Math.hypot(dx,dz),10)
    }
    for(const lang of ['fi','sv','en'] as const) {
      const current=guide(lang)
      const at=(key:string)=>current.timeline.find(m=>m.key===key)?.tick
      const feedback=eventsFor(s,lang)
      expect(at('forced-brake')).toBe(forced.tick)
      expect(current.describe(frames[forced.tick]).message).toContain(feedback.find(e=>e.tick===forced.tick)!.tip)
      if(mode==='contact') {
        expect(at('impact')).toBe(s.tick)
        expect(at('vehicle-rear')).toBeUndefined()
        expect(current.describe(s).message).toContain(feedback.at(-1)!.tip)
        expect(current.describe(s).reading).toContain('0 cm')
      } else if(!tram) {
        const near=s.events.find(e=>e.rule==='nearMiss')!
        expect(at('nearMiss')).toBe(near.tick)
        expect(at('closest-0')).toBe(near.tick-1)
        const frame=frames[near.tick-1]
        expect(junctionGap(frame,car(frame)).distance).toBeCloseTo(near.closePass!.gap,10)
      }
    }
  })
}
