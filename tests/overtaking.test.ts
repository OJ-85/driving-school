import {beforeAll,expect,it} from 'vitest'
import {overtaking,startOvertaking,stepOvertaking,overtakingSteering} from '../src/sim/overtaking'
import {prepareCollisions} from '../src/sim/collisions'
import {newRecording,reconstruct} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {assess} from '../src/learning/assessment'
import {readOvertakingRoads} from '../src/content/overtaking-road'
import {peltotieFeedback,peltotieReplay} from '../src/view/peltotie-review'
import {peltotieGuide} from '../src/view/peltotie-guide'
import {overtakingCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
function drive(key:'meet'|'pass',wait:number,abort=false,check=true) {
  const v=overtaking.scenarios[key],recording=newRecording(85,v.id)
  let s=startOvertaking(85,v),homeAt:number|null=null
  while (s.outcome==='driving') {
    const t=s.tick
    const input:Input={...neutral,gas:s.speed<(t<wait || abort ? 12.75 : 21.65),steer:overtakingSteering(s)}
    if (check && t===wait+8) input.check='mirror-left'
    if (check && t===wait+20) input.check='shoulder-left'
    if (t===wait+35) input.signal='left'
    if (homeAt===null && s.phase==='passing' && (abort || s.lead.z-s.z>4.4+overtaking.triggers.returnSeconds*s.lead.speed+3)) homeAt=t
    if (check && t===homeAt) input.check='mirror-right'
    if (homeAt!==null && t===homeAt+15) input.signal='right'
    recording.inputs.push(input)
    s=stepOvertaking(s,input)
  }
  return {s,recording}
}
it('meets both oncoming cars behind the lead without crossing the solid lines',()=>{
  const {s,recording}=drive('meet',Infinity)
  expect(s).toMatchObject({outcome:'finished',phase:'home',passed:false,events:[]})
  expect(s.z-s.lead.z).toBeGreaterThan(s.speed*overtaking.triggers.followingSeconds+4.4)
  const frames=reconstruct(recording)
  expect(frames.at(-1)).toEqual(s)
  const {labels}=peltotieReplay(s,peltotieGuide(frames,'en',recording.inputs)!.observations,[],'en')
  const meetings=[...labels].filter(([,label])=>label==='Oncoming car alongside')
  expect(meetings).toHaveLength(2)
  for (const [tick] of meetings) {
    const frame=frames[tick]
    expect(frame.world==='overtaking' && frame.oncoming.some(a=>Math.abs(a.z-frame.z)<1)).toBe(true)
  }
})
it('safely follows a sudden stop, holds position, and resumes after the brake lights go out', () => {
  const v=overtaking.scenarios.suddenStop
  const recording=newRecording(85,v.id)
  let s=startOvertaking(85,v)
  const {startTick,releaseTick}=s.hardBrake!
  while (s.outcome==='driving') {
    const waiting=s.tick>=startTick+10 && s.tick<releaseTick+120
    const input={...neutral,gas:!waiting && s.speed<(s.tick<startTick ? 14 : 12),brake:waiting}
    recording.inputs.push(input)
    s=stepOvertaking(s,input)
  }
  expect(s).toMatchObject({outcome:'finished',events:[]})
  const frames=reconstruct(recording)
  expect(frames[startTick-1]).toMatchObject({lead:{braking:false,speed:14}})
  expect(frames[startTick]).toMatchObject({lead:{braking:true},gapAtBrake:s.gapAtBrake})
  expect(s.gapAtBrake).toBeGreaterThan(50)
  expect(frames[releaseTick-1]).toMatchObject({lead:{braking:true,speed:0}})
  expect(frames[releaseTick]).toMatchObject({lead:{braking:false}})
  for (const [language,lights,brake,travel] of [
    ['fi','jarruvalot palavat','Oma jarrutus alkoi','jatkaa matkaa'],
    ['sv','Bromsljusen','Du började bromsa','kör vidare'],
    ['en','brake lights','You started braking','moving again'],
  ] as const) {
    const {labels}=peltotieReplay(s,peltotieGuide(frames,language,recording.inputs)!.observations,[],language)
    expect(labels.has(startTick)).toBe(true)
    expect(labels.get(startTick+11)).toBe(brake)
    expect(labels.has(releaseTick)).toBe(true)
    const braking=frames[startTick],moving=frames[releaseTick]
    if(braking.world!=='overtaking'||moving.world!=='overtaking') throw Error('Missing Peltotie frames')
    expect(overtakingCue(braking,undefined,language)).toContain(lights)
    expect(overtakingCue(moving,undefined,language)).toContain(travel)
    expect(peltotieFeedback(s,language).tip).toContain(s.gapAtBrake!.toLocaleString(language,{maximumFractionDigits:1})+' m')
  }
  expect(frames.at(-1)).toEqual(s)
})

it('assesses tailgating and rear-end contact as separate events during a sudden stop', () => {
  let s=startOvertaking(85,overtaking.scenarios.suddenStop)
  while (s.outcome==='driving') s=stepOvertaking(s,{...neutral,gas:true})
  expect(s.outcome).toBe('collision')
  expect(s.events.find(e=>e.rule==='following')!.tick).toBeLessThan(s.events.find(e=>e.rule==='contact')!.tick)
  expect(assess(s).events.at(-1)?.severity).toBe('vaaratilanne')
  const bad=structuredClone(overtaking)
  bad.scenarios.suddenStop.hardBrake.deceleration=0
  expect(()=>readOvertakingRoads(bad)).toThrow('.hardBrake')
})

it('passes after the oncoming car clears and returns ahead with a safe gap',()=>{
  const {s,recording}=drive('pass',280)
  expect(s).toMatchObject({outcome:'finished',phase:'home',passed:true,events:[]})
  const frames=reconstruct(recording)
  expect(frames.at(-1)).toEqual(s)
  expect(frames.some(f=>f.world==='overtaking' && f.phase==='passing' && f.x<0)).toBe(true)
  const {labels}=peltotieReplay(s,peltotieGuide(frames,'en',recording.inputs)!.observations,[],'en')
  expect(labels.get(frames.findIndex(f=>f.world==='overtaking' && f.phase==='passing'))).toContain('Car in the oncoming lane')
  expect(labels.get(frames.findIndex(f=>f.world==='overtaking' && f.passed))).toContain('Overtake completed in your lane')
})
it('replays the unsafe decision, the oncoming driver braking, and actual contact at separate ticks',()=>{
  const {s,recording}=drive('pass',0)
  expect(s.events.map(e=>e.rule)).toEqual(['gap','meeting','contact'])
  const frames=reconstruct(recording)
  expect(frames[s.events[1].tick]).toMatchObject({oncoming:[{braking:true}]})
  expect(frames[s.events[2].tick]).toMatchObject({outcome:'collision'})
  expect(assess(s).suggestion).toBe(s.scenarioId)
})
it('records missing checks on both lane changes and a solid-line crossing on a prohibited pass',()=>{
  expect(drive('pass',280,false,false).s.events.map(e=>e.rule)).toEqual(['outCheck','backCheck'])
  expect(drive('meet',0).s.events.map(e=>e.rule)).toContain('solid')
})
it('allows a safe return behind the lead without crediting a completed pass or assigning a driving fault',()=>{
  const {s}=drive('pass',280,true)
  expect(s).toMatchObject({outcome:'off-route',events:[],phase:'home',passed:false})
})
it('distinguishes a close following gap, cutting in and an unannounced lane change',()=>{
  const start=startOvertaking(85,overtaking.scenarios.pass)
  const tail=stepOvertaking({...start,z:start.lead.z+7,followingTicks:29},neutral)
  expect(tail.events.map(e=>e.rule)).toContain('following')
  const cut=stepOvertaking({...start,phase:'returning',reachedLeft:true,x:0.9,z:start.lead.z-7,
    speed:8,signal:'right'},neutral)
  expect(cut.events.map(e=>e.rule)).toContain('returnGap')
  expect(cut.lead.braking).toBe(true)
  expect(stepOvertaking({...start,heading:-0.07},neutral).events.map(e=>e.rule)).toContain('signal')
})
it('detects sustained speeding and rejects leaving the road',()=>{
  const start=startOvertaking(85,overtaking.scenarios.pass)
  expect(stepOvertaking({...start,speed:25,overLimitTicks:59},neutral).events.map(e=>e.rule)).toContain('speed')
  expect(stepOvertaking({...start,x:-3.7},neutral)).toMatchObject({outcome:'off-route',events:expect.arrayContaining([{tick:1,rule:'edge'}])})
})
it('reproduces seeded distances and rejects a lead vehicle that cannot be legally overtaken',()=>{
  const v=overtaking.scenarios.pass
  expect(startOvertaking(1,v).lead.z).not.toBe(startOvertaking(2,v).lead.z)
  const bad=structuredClone(overtaking)
  bad.scenarios.pass.traffic[0].speed=bad.map.limit/3.6
  expect(()=>readOvertakingRoads(bad)).toThrow('.traffic')
})
