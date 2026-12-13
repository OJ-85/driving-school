import { beforeAll, describe, expect, it } from 'vitest'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { keyboardSteer } from '../src/controls/steering'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { busLaneSection, busLaneStage, changeSteering, laneChange, startLaneChange, stepLaneChange } from '../src/sim/lane-change'
import { ambulanceBody } from '../src/sim/emergency-vehicle'
import { sirenLevels } from '../src/view/driving-sounds'
import { laneChangeRoad } from '../src/content/road-scenarios'
import { assess, eventsFor } from '../src/learning/assessment'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { HZ, neutral, steerToLane, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)
function drive(side: 'left'|'right', wait: number, prepare: boolean, variant = laneChange.scenarios[side]) {
  const recording = newRecording(85,variant.id)
  let state = startLaneChange(recording.seed,variant)
  while (state.outcome === 'driving') {
    const input: Input = {...neutral,gas:state.tick>=wait,steer:state.tick>=wait ? changeSteering(state) : 0}
    if (prepare && state.tick === wait-30) input.check = side === 'left' ? 'mirror-left' : 'mirror-right'
    if (prepare && state.tick === wait-15) input.check = side === 'left' ? 'shoulder-left' : 'shoulder-right'
    if (prepare && state.tick === wait-42) input.signal = side
    recording.inputs.push(input)
    state = stepLaneChange(state,input)
  }
  return {state,recording}
}
describe('changing lanes on a one-way street', () => {
  it.each([
    ['left',93,183,2,'raw'],['right',44,128,4,'raw'],['busLane',93,183,2,'raw'],['rearAmbulance',160,601,5,'raw'],
    ['left',93,184,8,'keyboard'],
  ] as const)('measures the closest frame in %s after waiting %i ticks (frame %i)',async (variant,wait,tick,cm,controls)=>{
    const scenario=laneChange.scenarios[variant], record=newRecording(85,scenario.id)
    expect(record.version).toBe(40)
    let s=startLaneChange(85,scenario)
    let wheel=0
    while(s.outcome==='driving'){
      const target=s.rearAmbulance && s.tick<650 ? 0.15 : s.trafficX
      const direction=s.tick<wait ? 0 : steerToLane(s,target)
      wheel=controls==='keyboard' ? keyboardSteer(wheel,direction,s.speed) : direction
      const input:Input={...neutral,gas:s.tick>=wait,steer:wheel}
      record.inputs.push(input)
      s=stepLaneChange(s,input,record.version)
    }
    const rule=s.rearAmbulance ? 'ambulanceNearMiss' : 'nearMiss'
    const passes=s.events.filter(e=>e.rule===rule)
    expect(s.outcome).toBe('finished')
    expect(passes).toHaveLength(1)
    expect(passes[0].tick).toBe(tick)
    const saved=packReplay(record), frame=(await playRecording(saved,tick)).state
    if(frame.world!=='lane-change') throw Error('Expected Asemakatu')
    const actor=frame.rearAmbulance ?? {x:frame.trafficX,z:frame.trafficZ}
    const shapes=collisionEngine(), shape=frame.rearAmbulance ? shapes.ambulance : shapes.car
    const gap=shapes.car.contactShape({x:frame.x,y:frame.z},frame.heading,shape,{x:actor.x,y:actor.z},0,1)!.distance
    expect(passes[0].closePass!.gap).toBeCloseTo(gap,5)
    expect(Math.round(gap*100)).toBe(cm)
    if(controls==='keyboard') expect(Math.round(frame.speed*3.6)).toBe(29)
    expect(passes[0].closePass!.speedKmh).toBeCloseTo(frame.speed*3.6)
    for(const language of ['fi','en','sv'] as const){
      const row=eventsFor(s,language).find(e=>e.tick===tick && e.severity==='vaaratilanne')
      expect(row?.practiceId).toBe(s.scenarioId)
      expect(row?.tip).toContain(cm+' cm')
      expect(row?.tip).toContain(Math.round(frame.speed*3.6)+' km/h')
    }
    expect((await playRecording(saved)).state).toEqual(s)
    const old=reconstruct({...record,version:2}).at(-1)
    expect(old).toMatchObject({outcome:s.outcome,x:s.x,z:s.z,trafficZ:s.trafficZ,events:s.events.filter(e=>!e.closePass)})
  })
  it.each([0.24,0.8,-0.01])('distinguishes a close pass, safe gap and contact with the following zipper car (%s m)',gap=>{
    const base=startLaneChange(85,laneChange.scenarios.zipper)
    let state:typeof base={...base,x:base.trafficX+1.8+gap,z:30,speed:8,trafficZ:-40,zipper:{...base.zipper!,followerZ:30,followerSpeed:3}}
    while(state.tick<195 && state.outcome==='driving') state=stepLaneChange(state,{...neutral,gas:true})
    const passes=state.events.filter(e=>e.closePass)
    if(gap===0.24){
      expect(passes).toHaveLength(1)
      expect(passes[0]).toMatchObject({rule:'followerNearMiss',tick:1})
      expect(passes[0].closePass!.gap).toBeCloseTo(gap,5)
    } else expect(passes).toEqual([])
    expect(state.outcome).toBe(gap<0?'collision':'driving')
  })
  it('rejects a lane-change recording with incompatible scenario or settings',()=>{
    const record=newRecording(85,laneChange.scenarios.right.id)
    for(const invalid of [{...record,scenarioId:'koivula-left-turn'},{...record,version:38},{...record,assists:{}},{...record,entryKmh:30}])
      expect(()=>startRecording(invalid)).toThrow()
  })
  it.each(['alternate','cut','straight'] as const)('drives the narrowing and replays the queue in order (%s)', mode => {
    const variant = laneChange.scenarios.zipper, recording = newRecording(85,variant.id)
    let s = startLaneChange(85,variant)
    const wait = mode === 'cut' ? 225 : 300
    while (s.outcome === 'driving') {
      const input: Input = {...neutral,gas:mode !== 'alternate' || (s.tick >= wait && s.speed < 6.8),
        steer:s.tick >= wait && mode !== 'straight' ? changeSteering(s) : 0}
      if (s.tick === wait-42) input.signal = 'left'
      if (s.tick === wait-30) input.check = 'mirror-left'
      if (s.tick === wait-15) input.check = 'shoulder-left'
      recording.inputs.push(input)
      s = stepLaneChange(s,input)
    }
    const frames = reconstruct(recording)
    expect(frames.at(-1)).toEqual(s)
    if (mode === 'alternate') {
      expect(assess(s,'en').scores.map(row=>row.strength)).toContain('You took your turn and merged between the two cars.')
      expect(assess(s,'sv').scores.map(row=>row.strength)).toContain('Du tog din plats mellan de två bilarna när det var din tur.')
      expect(s).toMatchObject({outcome:'finished',events:[]})
      expect(s.trafficZ+4.4).toBeLessThan(s.z)
      expect(s.zipper!.followerZ-4.4).toBeGreaterThan(s.z)
      expect(s.zipper!.followerSpeed).toBeLessThan(s.zipper!.cruise)
    } else {
      const rule = mode === 'cut' ? 'order' : 'kerb'
      expect(s.outcome).toBe(mode === 'cut' ? 'finished' : 'collision')
      expect(s.events.map(event => event.rule)).toEqual([rule])
      const tick = s.events[0].tick
      expect(frames[tick-1]).toMatchObject({events:[]})
      expect(frames[tick]).toMatchObject({events:[{tick,rule}]})
      expect(assess(s).events[0].tick).toBe(tick)
    }
  })
  it('detects the rear car separately from the first car', () => {
    const s = startLaneChange(85,laneChange.scenarios.zipper)
    const besideFollower = {...s,z:s.zipper!.followerZ,x:s.trafficX}
    expect(stepLaneChange(besideFollower,neutral)).toMatchObject({outcome:'collision',events:expect.arrayContaining([{tick:1,rule:'contact'}])})
  })
  it('lets the faster car pass, changes lane before the bus lane and replays the complete drive',() => {
    const {state,recording} = drive('left',5*HZ,true,laneChange.scenarios.busLane)
    expect(state).toMatchObject({outcome:'finished',events:[],phase:'settled',busLane:true})
    expect(busLaneStage(state)).toBe('after')
    expect(assess(state,'en').scores.map(row=>row.strength)).toContain('You used a permitted lane throughout the reserved section.')
    expect(reconstruct(recording).at(-1)).toEqual(state)
  })
  it('dates the first bus-lane incursion, retains it after E10.1 and reproduces it from the driving inputs',() => {
    const variant = laneChange.scenarios.busLane, recording = newRecording(85,variant.id)
    let state = startLaneChange(85,variant)
    while (state.outcome === 'driving') {
      const input = {...neutral,gas:true}
      recording.inputs.push(input)
      state = stepLaneChange(state,input)
    }
    expect(state.outcome).toBe('off-route')
    expect(state.events.map(event => event.rule)).toEqual(['reserved'])
    const frames = reconstruct(recording)
    expect(frames.at(-1)).toEqual(state)
    const tick = state.events[0].tick
    expect(frames[tick-1].z-2.2).toBeGreaterThan(busLaneSection.startZ)
    expect(frames[tick].z-2.2).toBeLessThanOrEqual(busLaneSection.startZ)
    expect(assess(state).events[0].tick).toBe(tick)
  })
  it('uses the angled footprint at the centre line and permits the right lane beyond the end sign',() => {
    const s = {...startLaneChange(85,laneChange.scenarios.busLane),phase:'settled' as const,speed:0,z:-25,x:-1.15}
    expect(stepLaneChange(s,neutral).events).toEqual([])
    expect(stepLaneChange({...s,heading:0.25},neutral).events.map(e => e.rule)).toEqual(['reserved'])
    const after = {...s,z:busLaneSection.endZ-3,x:1.9}
    expect(stepLaneChange(after,neutral)).toMatchObject({outcome:'driving',events:[]})
    expect(stepLaneChange({...after,z:busLaneSection.finishZ},neutral)).toMatchObject({outcome:'finished',events:[]})
  })
  it.each([
    {wait:195, outcome:'finished', rules:[]},
    {wait:400, outcome:'finished', rules:['ambulanceBraked']},
    {wait:0, outcome:'collision', rules:['mirror','shoulder','signal','contact']},
  ])('replays the rear ambulance, adjacent traffic and driver inputs with wait=$wait',({wait,outcome,rules}) => {
    const {state,recording} = drive('right',wait,true,laneChange.scenarios.rearAmbulance)
    expect(state.outcome).toBe(outcome)
    expect(state.events.map(event => event.rule)).toEqual(rules)
    if (!rules.length) expect(assess(state,'sv').scores.map(row=>row.strength)).toContain('Du rätade upp bilen i höger körfält så att ambulansen kunde passera.')
    expect(assess(state).events.map(event => event.tick)).toEqual(state.events.map(event => event.tick))
    const frames = reconstruct(recording)
    expect(frames.at(-1)).toEqual(state)
    const pass = state.rearAmbulance!.passedAt
    if (outcome === 'collision') { expect(pass).toBeNull(); return }
    expect(pass).not.toBeNull()
    const before = frames[pass!-1], after = frames[pass!]
    if (before.world !== 'lane-change' || after.world !== 'lane-change') throw Error('Expected Asemakatu')
    const noseZ = (s:typeof after) => s.z-2.2*Math.abs(Math.cos(s.heading))-0.9*Math.abs(Math.sin(s.heading))
    expect(before.rearAmbulance!.z+ambulanceBody.y).toBeGreaterThanOrEqual(noseZ(before))
    expect(after.rearAmbulance!.z+ambulanceBody.y).toBeLessThan(noseZ(after))
    expect(sirenLevels(after)!.pan).toBeLessThan(0)
    if (wait===195) expect(after.rearAmbulance!.speed).toBe(after.rearAmbulance!.cruise)
  })
  it('keeps the ambulance behind a stopped learner and reports a missed pass at the finish',() => {
    const original = startLaneChange(85,laneChange.scenarios.rearAmbulance)
    let stopped = original
    while (stopped.outcome === 'driving') stopped = stepLaneChange(stopped,{...neutral,brake:true})
    expect(stopped.outcome).toBe('timeout')
    expect(stopped.rearAmbulance!.passedAt).toBeNull()
    expect(stopped.rearAmbulance!.z-ambulanceBody.y).toBeGreaterThan(stopped.z+2.2)
    expect(stopped.events.map(e => e.rule)).toEqual(['ambulanceBraked'])
    let straight = original
    while (straight.outcome === 'driving') straight = stepLaneChange(straight,{...neutral,gas:true})
    expect(straight.outcome).toBe('off-route')
    expect(straight.events.map(e => e.rule)).toEqual(['ambulanceBraked','noPass'])
  })
  it('detects a side contact with the rear of the long ambulance separately from the other car',() => {
    const base = startLaneChange(85,laneChange.scenarios.rearAmbulance)
    const beside = {...base,speed:0,rearAmbulance:{...base.rearAmbulance!,z:base.z-4.9,speed:0}}
    expect(stepLaneChange(beside,neutral)).toMatchObject({outcome:'collision',events:[{tick:1,rule:'ambulanceContact'}]})
    expect(stepLaneChange({...beside,x:base.x+2.15},neutral).events.map(e=>e.rule)).not.toContain('ambulanceContact')
  })
  it.each(['left','right'] as const)('checks the %s side, yields space and finishes aligned on the target lane', side => {
    const {state,recording} = drive(side,5*HZ,true)
    expect(state).toMatchObject({outcome:'finished',events:[],phase:'settled'})
    expect(Math.abs(state.x-laneChangeRoad.lanes[side].end.x)).toBeLessThan(0.35)
    expect(assess(state).events).toEqual([])
    expect(reconstruct(recording).at(-1)).toEqual(state)
  })
  it('records an immediate unsafe merge at the actual conflict tick', () => {
    const {state,recording} = drive('left',0,false)
    expect(state.events.map(e => e.rule)).toEqual(expect.arrayContaining(['mirror','shoulder','signal']))
    const event = state.events.find(e => e.rule === 'contact' || e.rule === 'rear')!
    expect(event).toBeDefined()
    expect(reconstruct(recording)[event.tick]).toMatchObject({tick:event.tick, events:expect.arrayContaining([event])})
  })
  it('requires recent, direction-specific observations before movement begins', () => {
    const base = startLaneChange(85,laneChange.scenarios.right)
    const s = {...base,tick:500,signal:'right' as const,signalSince:450,mirrorTick:1,shoulderTick:3}
    const wrong = stepLaneChange(s,{...neutral,check:'shoulder-left'})
    expect(wrong.shoulderTick).toBe(3)
    const changing = stepLaneChange({...wrong,x:base.x+0.26},{...neutral,check:'mirror-right'})
    expect(changing.events.map(e => e.rule)).toEqual(['mirror','shoulder'])
    const late = stepLaneChange({...wrong,x:base.x+0.26,signalSince:wrong.tick},neutral)
    expect(late.events.map(e => e.rule)).toContain('signal')
    const cancelled = stepLaneChange(changing,{...neutral,signal:'off'})
    expect(cancelled.events.map(e => e.rule)).toContain('signal')
  })
  it('distinguishes a braking follower, short forward gap, contact, kerb and missed destination', () => {
    const s = {...startLaneChange(85,laneChange.scenarios.left),x:-0.8,phase:'changing' as const,signal:'left' as const}
    const rear = stepLaneChange({...s,trafficZ:s.z+6},neutral)
    expect(rear.trafficBraking).toBe(true)
    expect(rear.events.map(e => e.rule)).toContain('rear')
    const front = stepLaneChange({...s,trafficZ:s.z-5,speed:8,trafficSpeed:4},neutral)
    expect(front.events.map(e => e.rule)).toContain('front')
    expect(stepLaneChange({...s,trafficZ:s.z},neutral).outcome).toBe('collision')
    expect(stepLaneChange({...s,x:-laneChange.map.laneWidth},neutral).events.at(-1)?.rule).toBe('kerb')
    const missed = stepLaneChange({...s,x:-s.trafficX,z:laneChange.triggers.finishZ},neutral)
    expect(missed).toMatchObject({outcome:'off-route',events:expect.arrayContaining([expect.objectContaining({rule:'missed'})])})
    expect(stepLaneChange(missed,neutral)).toBe(missed)
  })
})
