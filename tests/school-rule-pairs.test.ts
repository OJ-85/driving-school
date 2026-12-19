import {expect,it} from 'vitest'
import {eventsFor} from '../src/learning/assessment'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {exceedsSchoolSpeed,nearChildren,postedLimit,schoolText,schoolZone,startSchool,stepSchool,type SchoolState} from '../src/sim/school-zone'
import {neutral} from '../src/sim/vehicle'
import {schoolGuide,schoolSpeed} from '../src/view/school-guide'
import {checkRulePair,replayDrive} from './rule-pair'

const {map,triggers,rules}=schoolZone
function drive(cruise:number,slowAt:number) {
  const record=newRecording(schoolZone.seed,schoolZone.scenarios.standard.id)
  let state=startRecording(record) as SchoolState
  while(state.outcome==='driving') {
    const target=state.tick<slowAt ? cruise : 18
    const input={...neutral,gas:state.speed*3.6<target,brake:state.speed*3.6>target+1}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as SchoolState
  }
  return {state,record}
}

// Move the decision to slow down by one tick in each pair. The initial
// speed, traffic and random seed stay the same throughout.
for(const [cruise,cutoff,rule,segment] of [
  [44,48,'limit',0],
  [36,145,'limit',1],
  [27,325,'children',1],
] as const) {
  it('isolates '+rule+' in school road segment '+segment,()=>{
    const spec=rules[rule]
    const good=drive(cruise,cutoff-1),bad=drive(cruise,cutoff)
    const {faultFrames,feedback}=checkRulePair(good,bad,
      rule,{...spec,tip:schoolText(spec.tip)},3)
    const {tick}=feedback
    const frame=faultFrames[tick],before=faultFrames[tick-1]
    expect(frame.events[0]).toMatchObject({segment,rule,tick,limit:postedLimit(frame.z)})
    expect(bad.record.inputs[cutoff-1].brake).toBe(false)
    expect(good.record.inputs[cutoff-1].brake).toBe(true)
    if(rule==='children') {
      expect(nearChildren(before.z)).toBe(false)
      expect(nearChildren(frame.z)).toBe(true)
      expect(frame.speed*3.6).toBeGreaterThan(triggers.cautionSpeed)
      expect(frame.speed*3.6).toBeLessThan(map.schoolLimit)
    } else {
      expect(before.speed*3.6).toBeLessThanOrEqual(postedLimit(before.z))
      expect(frame.speed*3.6).toBeGreaterThan(postedLimit(frame.z))
      if(segment===1) {
        expect(before.z-2.2).toBeGreaterThan(map.entryZ)
        expect(frame.z-2.2).toBeLessThanOrEqual(map.entryZ)
      }
    }
    for(const lang of ['fi','sv','en'] as const) {
      const guide=schoolGuide(faultFrames,lang,bad.record.inputs)!
      expect(guide.observations.find(m=>m.key==='brake-'+(cutoff+1))).toMatchObject({tick:cutoff+1})
      const event=eventsFor(frame,lang)[0]
      expect(feedback.lawCheckedOn).toBe('2026-12-19')
      expect(eventsFor(bad.state,lang)[0].tip).toBe(event.tip)
      expect(event.tip).toContain(schoolSpeed(frame.speed,lang))
      expect(guide.timeline.find(m=>m.key===rule+'-'+segment)).toMatchObject({tick,label:event.title})
      expect(guide.describe(frame).message).toBe(event.tip)
      expect(guide.describe(frame).message).not.toContain('{cautionSpeed}')
    }
  })
}

it('keeps three separate speed events and uses the rear bumper when clearing the gate',()=>{
  const bad=drive(44,1000),frames=replayDrive(bad)
  const guide=schoolGuide(frames,'en',bad.record.inputs)!
  const events=guide.timeline.filter(m=>m.key.startsWith('limit-'))
  expect(events.map(m=>m.tick)).toEqual([48,142,372])
  expect(guide.observations.map(m=>m.key)).toEqual(['sign-30','gate','clear','sign-40'])
  const clear=guide.observations[2].tick
  const finish=Math.min(...frames[0].children.map(c=>c.z))-triggers.clearanceDistance
  expect(frames[clear-1].z+2.2).toBeGreaterThanOrEqual(finish)
  expect(frames[clear].z+2.2).toBeLessThan(finish)
  expect(guide.describe(frames[clear-1]).reading).toContain('Exercise target at most 20 km/h')
  expect(guide.describe(frames[clear]).reading).not.toContain('Exercise target')
  expect(schoolGuide(frames.slice(0,40),'fi',bad.record.inputs.slice(0,39))!.timeline).toEqual([])
})

it('allows exactly 30 km/h in the signed area and detects the next increase',()=>{
  const entry={...startSchool(),z:map.entryZ,speed:30/3.6+.45/60}
  const exact=stepSchool(entry,neutral)
  expect(exact.speed).toBe(30/3.6)
  expect(exact.events).toEqual([])
  const over=stepSchool({...entry,speed:entry.speed+.001},neutral)
  expect(over.events).toMatchObject([{rule:'limit',limit:30}])
  expect(eventsFor(over,'en')[0].tip).toContain('Your speed > 30 km/h · Speed limit 30 km/h.')
})

it('preserves sub-decimal overshoots in the speed caption',()=>{
  for(const n of [20,30,40]) {
    expect(exceedsSchoolSpeed(n/3.6,n)).toBe(false)
    expect(exceedsSchoolSpeed((n+.01)/3.6,n)).toBe(true)
    expect(schoolSpeed(n/3.6,'en')).toBe('Your speed '+n+' km/h')
    expect(schoolSpeed((n+.01)/3.6,'en')).toBe('Your speed > '+n+' km/h')
  }
})

it('distinguishes a missed exercise target from speeding at the gate',()=>{
  const run=drive(27,1000),frames=replayDrive(run)
  const guide=schoolGuide(frames,'en',run.record.inputs)!
  const tick=guide.timeline.find(m=>m.key==='gate')!.tick
  const reading=(speed:number)=>guide.describe({...frames[tick],speed:speed/3.6}).reading.split('\n')
  expect(guide.describe(frames[tick-1]).reading).not.toContain('(+')
  expect(reading(20).slice(0,2)).toEqual(['Speed limit 30 km/h','Exercise target at most 20 km/h'])
  expect(reading(20.01)[1]).toContain('(< +0.1 km/h)')
  expect(reading(27).slice(0,2)).toEqual(['Speed limit 30 km/h','Exercise target at most 20 km/h (+7 km/h)'])
  expect(reading(30)[0]).toBe('Speed limit 30 km/h')
  expect(reading(32.4).slice(0,2)).toEqual(['Speed limit 30 km/h (+2.4 km/h)','Exercise target at most 20 km/h (+12.4 km/h)'])
})

it('places a brake press at the pre-input bumper even on the sign crossing step',()=>{
  const before={...startSchool(),z:map.entryZ+2.2+.12}
  const input={...neutral,brake:true}
  const after=stepSchool(before,input)
  expect(postedLimit(after.z)).toBe(30)
  const guide=schoolGuide([before,after],'en',[input])!
  expect(guide.describe(after).reading).toContain('Last brake press · 0.1\u00a0m before the sign')
  expect(guide.describe(before).reading).toContain('Brake not yet pressed')
})

it('tracks separate presses across the gate, including backward seeks and a held pedal',()=>{
  const run=drive(27,360),frames=replayDrive(run)
  const guide=schoolGuide(frames,'en',run.record.inputs)!
  const at=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
  const reading=(tick:number)=>guide.describe(frames[tick]).reading
  const latest=(tick:number)=>reading(tick).split('\n').at(-1)
  const gate=at('gate'),second=at('brake-361'),clear=at('clear')
  const zoneStart=Math.max(...frames[0].children.map(c=>c.z))+triggers.approachDistance
  const after=(zoneStart-(frames[second-1].z-2.2)).toLocaleString('en',{maximumFractionDigits:1})
  expect(latest(second)).toBe('Last brake press · '+after+'\u00a0m past the start of the zone')
  expect(latest(second+5)).toBe(latest(second))
  expect(latest(gate)).toBe('Last brake press · 43.4\u00a0m before the zone')
  expect(latest(second-1)).toBe(latest(gate))
  expect(latest(at('sign-30'))).toBe('Last brake press · 26.8\u00a0m before the sign')
  expect(latest(clear-1)).toBe(latest(second))
  expect(reading(clear)).not.toContain('Last brake press')
})
