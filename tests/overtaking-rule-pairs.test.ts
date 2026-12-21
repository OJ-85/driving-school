import {beforeAll,expect,it} from 'vitest'
import {peltotieGuide} from '../src/view/peltotie-guide'
import {assess,eventsFor} from '../src/learning/assessment'
import {prepareCollisions,rapierContact} from '../src/sim/collisions'
import {overtaking,overtakingSteering,type OvertakingState} from '../src/sim/overtaking'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {axlePositions,bodyPoint,halfWheelTrack,HZ,neutral,type Input} from '../src/sim/vehicle'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)
const {map,triggers,rules,scenarios}=overtaking
type Scenario=keyof typeof scenarios
type Driver=(s:OvertakingState)=>Partial<Input>

function drive(key:Scenario,driver:Driver) {
  const record=newRecording(overtaking.seed,scenarios[key].id)
  let state=startRecording(record) as OvertakingState
  while(state.outcome==='driving') {
    const input={...neutral,...driver(state)}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as OvertakingState
  }
  return {state,record}
}

const follow:Driver=s=>({gas:s.speed<12.75})
function pass(wait=280,back=1430,change?:(s:OvertakingState,i:Input)=>void):Driver {
  return s=>{
    const t=s.tick
    const input:Input={...neutral,gas:s.speed<(t<wait || s.solid ? 12.75 : 21.65),steer:overtakingSteering(s)}
    if(t===wait+8) input.check='mirror-left'
    if(t===wait+20) input.check='shoulder-left'
    if(t===wait+35) input.signal='left'
    if(t===back) input.check='mirror-right'
    if(t===back+15) input.signal='right'
    change?.(s,input)
    return input
  }
}

function pair(scenario:Scenario,rule:keyof typeof rules,grade:number,clean:Driver,fault:Driver) {
  const good=drive(scenario,clean),bad=drive(scenario,fault)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,rule,rules[rule],grade)
  const {tick}=feedback
  expect(faultFrames[tick].events).toEqual(bad.state.events)
  for(const lang of ['fi','sv','en'] as const) {
    const guide=peltotieGuide(faultFrames,lang,bad.record.inputs)!
    const event=eventsFor(bad.state,lang)[0]
    expect(guide.timeline.find(m=>m.key===rule)).toMatchObject({tick,label:event.title})
    expect(guide.describe(faultFrames[tick]).message).toBe(event.tip)
    expect(guide.timeline.map(m=>m.tick)).toEqual(guide.timeline.map(m=>m.tick).sort((a,b)=>a-b))
  }
  expect(assess(bad.state).suggestion).toBe(bad.state.scenarioId)
  return {cleanFrames,faultFrames,cleanInputs:good.record.inputs,faultInputs:bad.record.inputs,at:faultFrames[tick],before:faultFrames[tick-1],end:bad.state}
}

const stopAt=(delay:number):Driver=>s=>{
  const {startTick,releaseTick}=s.hardBrake!
  const wait=s.tick>=startTick+delay && s.tick<releaseTick+120
  return {gas:!wait && s.speed<(s.tick<startTick ? 14 : 12),brake:wait}
}
const park:Driver=({tick:t,speed})=>({
  steer:t>=270 && t<275 ? 1 : t>=345 && t<350 ? -1 : 0,signal:t===250?'right':undefined,
  brake:t>=400,selectGear:t>400 && speed===0?'P':undefined,
})

// Steering follows the selected lane. Change the observation tick without
// moving the steering or indicator input so both drives turn at the same time.
type Check=NonNullable<Input['check']>
const checkAt=(check:Check,tick:number)=>pass(280,1430,(s,i)=>{
  if(i.check===check || (check==='mirror-center' && i.check==='mirror-right')) i.check=undefined
  if(s.tick+1===tick) i.check=check
})
for(const [check,field,turn,rule] of [
  ['mirror-left','leftMirror',324,'outCheck'],
  ['shoulder-left','leftShoulder',324,'outCheck'],
  ['mirror-right','backMirror',1455,'backCheck'],
  ['mirror-center','backMirror',1455,'backCheck'],
] as const) {
  it('accepts '+check+' exactly five seconds before steering, then expires it',()=>{
    const oldest=turn-triggers.checkSeconds*HZ
    const {at,before,cleanFrames,faultFrames,cleanInputs,faultInputs}=pair('pass',rule,3,checkAt(check,oldest),checkAt(check,oldest-1))
    expect(peltotieGuide(cleanFrames,'en',cleanInputs)!.checks.find(c=>c.tick===oldest)?.status).toBe('valid')
    expect(peltotieGuide(faultFrames,'en',faultInputs)!.checks.find(c=>c.tick===oldest-1)?.status).toBe('expired')
    expect(cleanFrames[turn-1][field]).toBe(oldest)
    expect(before[field]).toBe(oldest-1)
    expect(at.tick).toBe(turn)
    expect(at.phase).toBe(rule==='outCheck' ? 'outbound' : 'returning')
  })
  it('rejects '+check+' on the steering tick itself',()=>{
    const {at,before,cleanFrames,faultFrames,faultInputs}=pair('pass',rule,3,checkAt(check,turn-1),checkAt(check,turn))
    expect(peltotieGuide(faultFrames,'sv',faultInputs)!.checks.find(c=>c.tick===turn)?.status).toBe('late')
    expect(cleanFrames[turn-1][field]).toBe(turn-1)
    expect(before[field]).toBeNull()
    expect(at).toMatchObject({tick:turn,gaze:check})
  })
}

for(const [signal,start,end] of [['left',324,441],['right',1455,1549]] as const) {
  it('requires the '+signal+' signal before the first steering threshold',()=>{
    const signalAt=(tick:number)=>pass(280,1430,(s,i)=>{
      if(i.signal===signal) i.signal=undefined
      if(s.tick+1===tick) i.signal=signal
      // Give both drivers the same steering target even before the signal comes on.
      if(s.tick>=(signal==='left' ? 316 : 1446) && s.tick<start)
        i.steer=overtakingSteering({...s,signal})
    })
    const {at,before,cleanFrames}=pair('pass','signal',3,signalAt(start-1),signalAt(start))
    expect(cleanFrames[start-1].signal).toBe(signal)
    expect(before.signal).not.toBe(signal)
    expect(at).toMatchObject({tick:start,signal})
    expect(at.heading).toBe(cleanFrames[start].heading)
  })
  it('keeps the '+signal+' signal on until the car settles into its lane',()=>{
    const cancel=(tick:number)=>pass(280,1430,(s,i)=>{if(s.tick+1===tick)i.signal='off'})
    const {at,before,cleanFrames}=pair('pass','signal',3,cancel(end),cancel(end-1))
    expect(at.tick).toBe(end-1)
    expect(before.signal).toBe(signal)
    expect(at.signal).toBe('off')
    expect(cleanFrames[end-1].signal).toBe(signal)
    expect(cleanFrames[end].phase).toBe(signal==='left' ? 'passing' : 'home')
  })
}

it('reports missing checks only for manoeuvres actually started',()=>{
  const {faultFrames,faultInputs}=pair('pass','outCheck',3,pass(),pass(280,1430,(s,i)=>{if(s.phase==='home')i.check=undefined}))
  const guide=peltotieGuide(faultFrames,'en',faultInputs)!
  expect(guide.checks.map(c=>c.status)).toEqual(['missing','missing','valid'])
  expect(guide.checks.slice(0,2).every(c=>c.tick===undefined)).toBe(true)
  expect(peltotieGuide(faultFrames.slice(0,200),'fi',faultInputs)!.checks).toEqual([])
})

it('records entering the opposing lane too early without forcing any braking',()=>{
  const {at,before,end,faultFrames}=pair('pass','gap',2,pass(190,1340),pass(189,1339))
  expect(before.reachedLeft).toBe(false)
  expect(at.reachedLeft).toBe(true)
  expect(before.oncoming[0].z).toBeLessThan(at.z)
  expect(faultFrames.some(f=>f.oncoming.some(car=>car.braking))).toBe(false)
  expect(end).toMatchObject({passed:true,outcome:'finished'})
})

it('tests the four-second return margin between the two bumpers',()=>{
  const {at,before,end,faultFrames,faultInputs}=pair('pass','returnGap',2,pass(280,1316),pass(280,1315))
  const rear=Math.max(bodyPoint(at,-.9,2.2).z,bodyPoint(at,.9,2.2).z)
  const gap=before.lead.z-2.2-rear
  expect(at.phase).toBe('returning')
  const detail=peltotieGuide(faultFrames,'en',faultInputs)!.describe(at)
  expect(detail.reading).toContain(gap.toLocaleString('en',{maximumFractionDigits:2})+'\u00a0m')
  expect(detail.reading).toContain('4\u00a0s / 51.2\u00a0m')
  expect(gap).toBeGreaterThan(0)
  expect(gap).toBeLessThan(at.lead.speed*triggers.returnSeconds)
  expect(end).toMatchObject({passed:true,outcome:'finished'})
})

it('detects side contact during the return even before a positive gap opens',()=>{
  const {at,before,end}=pair('pass','contact',1,pass(),pass(280,962))
  const hit=(s:OvertakingState)=>rapierContact(s,overtaking.spawn.x,s.lead.z,'car')
  expect(at.phase).toBe('returning')
  expect(hit(before)).toBe(false)
  expect(hit(at)).toBe(true)
  expect(end).toMatchObject({outcome:'collision',tick:at.tick})
})

it('grades the left wheels crossing a solid line even after both oncoming cars pass',()=>{
  const {at,before,end}=pair('meet','solid',2,follow,pass(600,780))
  const wheel=(s:OvertakingState)=>Math.min(...axlePositions.map(z=>bodyPoint(s,-halfWheelTrack,z).x))
  expect(at.oncoming.every(car=>car.z>at.z)).toBe(true)
  expect(wheel(before)).toBeGreaterThan(.14)
  expect(wheel(at)).toBeLessThanOrEqual(.14)
  expect(end).toMatchObject({outcome:'finished',passed:false})
})

it('ends the drive when a body corner leaves the right edge',()=>{
  const {at,before,end}=pair('meet','edge',2,follow,s=>({...follow(s),steer:1}))
  const side=(s:OvertakingState)=>Math.max(bodyPoint(s,.9,-2.2).x,bodyPoint(s,.9,2.2).x)
  expect(side(before)).toBeLessThanOrEqual(map.roadHalfWidth)
  expect(side(at)).toBeGreaterThan(map.roadHalfWidth)
  expect(end.outcome).toBe('off-route')
})

it('requires a full second over the posted limit even at the finish',()=>{
  const accelerate=(tick:number)=>pass(280,1430,(s,i)=>{if(s.tick>=tick)i.gas=true})
  const {at,before,cleanFrames}=pair('pass','speed',3,accelerate(1546),accelerate(1545))
  expect(cleanFrames.at(-1)!.overLimitTicks).toBe(HZ-1)
  expect(before.overLimitTicks).toBe(HZ-1)
  expect(at.overLimitTicks).toBe(HZ)
  expect(at.speed*3.6).toBeGreaterThan(map.limit)
})

it('separates sustained short following distance from rear-end impact',()=>{
  const {at,before,end,cleanFrames,cleanInputs}=pair('suddenStop','following',3,stopAt(144),stopAt(145))
  const guide=peltotieGuide(cleanFrames,'en',cleanInputs)!
  const {startTick,releaseTick}=at.hardBrake!
  const braking=cleanFrames.slice(startTick,releaseTick)
  const shortest=braking.reduce((a,b)=>a.z-a.lead.z<=b.z-b.lead.z ? a : b)
  expect(guide.observations.find(m=>m.key==='closest')?.tick).toBe(shortest.tick)
  expect(guide.describe(cleanFrames[startTick]).reading).not.toContain('Brake lights to')
  expect(guide.describe(cleanFrames[startTick+145]).reading).toContain('Brake lights to your braking · 2.42\u00a0s')
  expect(Math.max(...cleanFrames.map(f=>f.followingTicks))).toBeLessThan(HZ/2)
  expect(before.followingTicks).toBe(HZ/2-1)
  expect(at.followingTicks).toBe(HZ/2)
  expect(at.lead.braking).toBe(true)
  expect(end.outcome).toBe('finished')
})

it('distinguishes existing braking, same-tick braking, and no response before impact',()=>{
  for(const [delay,expected] of [[-2,'already braking'],[-1,'your braking · 0\u00a0s'],[600,'did not brake']] as const) {
    const {record,state}=drive('suddenStop',stopAt(delay))
    const frames=reconstruct(record) as OvertakingState[]
    const guide=peltotieGuide(frames,'en',record.inputs)!
    expect(guide.describe(state).reading).toContain(expected)
    const early=peltotieGuide(frames.slice(0,200),'en',record.inputs)!
    expect(early.observations.some(m=>m.key==='closest')).toBe(false)
    expect(early.describe(frames[199]).reading).not.toContain('did not brake')
  }
})

for(const [kind,grade] of [['phone',2],['passenger',3]] as const) {
  it('distinguishes deferring the '+kind+' distraction from looking away while moving',()=>{
    const react=stopAt(10)
    const respond=(action:'defer'|'engage'):Driver=>s=>({...react(s),
      attention:s.tick===158 ? action : s.tick===258 ? 'return' : undefined})
    const {at,cleanFrames,faultFrames,end,cleanInputs,faultInputs}=pair(kind,kind,grade,respond('defer'),respond('engage'))
    expect(at.tick).toBe(159)
    expect(cleanFrames[at.tick].distraction?.deferredAt).toBe(at.tick)
    expect(at.gaze).toBe(kind==='phone' ? 'down' : 'right')
    expect(faultFrames[at.hardBrake!.startTick].lead.braking).toBe(true)
    const guide=peltotieGuide(faultFrames,'en',faultInputs)!
    expect(guide.describe(faultFrames[239]).message).not.toContain('while you were looking away')
    expect(guide.describe(faultFrames[240]).message).toContain('while you were looking away')
    expect(guide.describe(faultFrames[259]).reading).toContain('Eyes off the road · 1.67\u00a0s / '+
      end.distraction!.awayMetres.toLocaleString('en',{maximumFractionDigits:2})+'\u00a0m')
    expect(peltotieGuide(cleanFrames,'en',cleanInputs)!.describe(cleanFrames[259]).reading).not.toContain('Eyes off the road')
    expect(end.distraction).toMatchObject({awayTicks:100,returnedAt:259})
    expect(end.outcome).toBe('finished')
  })
}

it('checks the rest-area indicator before crossing the road edge',()=>{
  const {at,before,end,cleanFrames,cleanInputs,faultFrames,faultInputs}=pair('fatigue','restSignal',3,park,s=>({...park(s),signal:undefined}))
  expect(before.x).toBeLessThanOrEqual(map.roadHalfWidth)
  expect(at.x).toBeGreaterThan(map.roadHalfWidth)
  for(const [frames,inputs] of [[cleanFrames,cleanInputs],[faultFrames,faultInputs]] as const){
    const guide=peltotieGuide(frames,'en',inputs)!
    const edge=guide.observations.find(m=>m.key.startsWith('rest-edge-'))!
    expect(edge.tick).toBe(at.tick)
    expect(guide.observations.find(m=>m.key==='rest-area')!.tick).toBeGreaterThan(edge.tick)
    expect(guide.describe(frames[edge.tick]).reading).toContain('Car not fully')
    expect(guide.describe(frames[edge.tick]).reading).toContain(frames===cleanFrames ? 'indicator on before' : 'indicator off before')
  }
  // A signal first switched on in the crossing frame is already late.
  const late=drive('fatigue',s=>({...park(s),signal:s.tick===at.tick-1?'right':undefined}))
  expect(late.state.events).toEqual([{tick:at.tick,rule:'restSignal'}])
  const frames=reconstruct(late.record) as OvertakingState[]
  expect(frames[at.tick].signal).toBe('right')
  expect(peltotieGuide(frames,'en',late.record.inputs)!.describe(frames[at.tick]).reading).toContain('indicator off before')
  expect(end).toMatchObject({outcome:'finished',gear:'P',speed:0})
})

it('distinguishes parking to rest from continuing past the whole bay',()=>{
  const {at,before,end,cleanFrames,cleanInputs}=pair('fatigue','fatigue',1,park,()=>({}))
  expect(cleanFrames.at(-1)).toMatchObject({speed:0,gear:'P',outcome:'finished'})
  const guide=peltotieGuide(cleanFrames,'en',cleanInputs)!
  const entry=guide.observations.find(m=>m.key==='rest-area')!.tick
  expect(guide.describe(cleanFrames[entry-1]).reading).toContain('Car not fully')
  expect(guide.describe(cleanFrames[entry]).reading).toContain('Whole car')
  const stopped=guide.observations.find(m=>m.key.startsWith('stop-'))!.tick
  expect(guide.describe(cleanFrames[stopped]).reading).toContain('Gear · D')
  expect(guide.describe(cleanFrames.at(-1)!).reading).toContain('Gear · P')
  expect(before.z+2.2).toBeGreaterThanOrEqual(map.restArea.northZ)
  expect(at.z+2.2).toBeLessThan(map.restArea.northZ)
  expect(end).toMatchObject({outcome:'danger',tick:at.tick})
})
