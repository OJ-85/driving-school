import { beforeAll, describe, expect, it } from 'vitest'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { approachingLastCar, behindParkedRow, narrowStreet, narrowStreetSteering, parkedRowMargin, shouldWaitForOncoming, startNarrowStreet, stepNarrowStreet, type NarrowStreetState } from '../src/sim/narrow-street'
import { newRecording, reconstruct } from '../src/sim/replay'
import { eventsFor } from '../src/learning/assessment'
import { packReplay, unpackReplay } from '../src/learning/history'
import { narrowRoad } from '../src/content/road-scenarios'
import { narrowIncidentTick, narrowStreetGuide } from '../src/view/narrow-street-guide'
import { narrowGaps } from '../src/view/narrow-street-gaps'
import { narrowStreetFraming } from '../src/view/world-views'
import { debugNetwork } from '../src/view/debug-network'
import { debugTraffic } from '../src/view/debug-traffic'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function checkTraffic(s: NarrowStreetState): Input['check'] {
  if (!s.movedOut) return s.outMirror ? 'shoulder-left' : 'mirror-left'
  if (approachingLastCar(s)) return s.backMirror ? 'shoulder-right' : 'mirror-right'
}

function drive(waitForOncoming: boolean, indicate: boolean, observe = true, variant = narrowStreet.scenarios.standard, seed = 85) {
  let s = startNarrowStreet(seed,variant)
  const record = newRecording(seed,variant.id)
  let started = false, indicatedReturn = false
  while (s.outcome === 'driving') {
    const wait = waitForOncoming && !started && shouldWaitForOncoming(s)
    const input: Input = { ...neutral, brake: wait, gas: !wait && s.speed*3.6<28, steer: wait ? 0 : narrowStreetSteering(s) }
    if (observe) input.check = checkTraffic(s)
    if (!wait && !started) {
      started = true
      if (indicate) input.signal = 'left'
    }
    if (indicate && !indicatedReturn && behindParkedRow(s)) {
      input.signal = 'right'
      indicatedReturn = true
    }
    record.inputs.push(input)
    s = stepNarrowStreet(s, input)
  }
  return { s, record }
}

describe('meeting on a narrow residential street', () => {
  it.each(Object.values(narrowStreet.scenarios))('frames the entire meeting on $id without chasing departing traffic',variant=>{
    const {s,record}=drive(true,true,true,variant)
    expect(s.outcome).toBe('finished')
    const frames=reconstruct(record)
    const first=startNarrowStreet(record.seed,variant)
    for(const [width,height] of [[320,256],[390,405],[445,960],[800,720],[1280,480]]) {
      const view=narrowStreetFraming(first,width,height,51)
      const inside=(x:number,z:number,y:number)=>{
        const scale=height/(2*(view.height-y)*Math.tan(51*Math.PI/360))
        const px=width/2+(x-view.x)*scale
        return px>Math.min(width/2,240) && px<width && Math.abs(z-view.z)*scale<height/2
      }
      const car=(x:number,z:number)=>[-2.6,2.6].every(dz=>[-1.2,1.2].every(dx=>inside(x+dx,z+dz,1.8)))
      const signs=narrowRoad.meetings.get(variant.id)
      if(signs) for(const sign of [signs.player,signs.oncoming]) expect(inside(sign.x,sign.z,3)).toBe(true)
      for(const parked of narrowRoad.parked) expect(car(parked.x,parked.z)).toBe(true)
      const missed=frames.find(frame=>{
        if(frame.world!=='narrow-street') return true
        const current=narrowStreetFraming(frame,width,height,51)
        return current.height!==view.height || current.x!==view.x || current.z!==view.z ||
          !car(frame.x,frame.z) || (frame.oncomingZ<=narrowStreet.spawn.z && !car(frame.oncomingX,frame.oncomingZ))
      })
      expect(missed?.tick).toBeUndefined()
    }
  })

  it('lets the oncoming car through, passes all parked cars and finishes wholly on the right', () => {
    const { s, record } = drive(true, true)
    expect(s, JSON.stringify(s)).toMatchObject({ outcome: 'finished', movedOut: true, returning: true, events: [] })
    expect(s.x - 0.9).toBeGreaterThan(0)
    const frames = reconstruct(record)
    expect(frames.at(-1)).toEqual(s)
    expect(frames.some(f => f.x < 0)).toBe(true)
  })
  it('records the first forced brake and replays the conflict at that tick', () => {
    const { s, record } = drive(false, true)
    const yieldEvent = s.events.find(e => e.rule === 'yield')
    expect(yieldEvent, JSON.stringify(s)).toBeDefined()
    expect(s.events.filter(e => e.rule === 'yield')).toHaveLength(1)
    const frames = reconstruct(record) as NarrowStreetState[]
    const tick = yieldEvent!.tick
    expect(frames[tick].braking).toBe(true)
    expect(frames[tick].oncomingSpeed).toBeLessThan(frames[tick - 1].oncomingSpeed)
    expect(frames.at(-1)).toEqual(s)
  })
  it('evaluates the outward and return signals independently of a successful yield', () => {
    const { s } = drive(true, false)
    expect(s.outcome).toBe('finished')
    expect(s.events.map(e => e.rule)).toEqual(['outSignal','backSignal'])
  })
  it('assesses each mirror and blind-spot check before its own manoeuvre', () => {
    const { s } = drive(true, true, false)
    expect(s.events.map(e => e.rule)).toEqual(['outMirror','outShoulder','backMirror','backShoulder'])
    const early = stepNarrowStreet(startNarrowStreet(85), { ...neutral, check: 'shoulder-right' })
    expect(early.backShoulder).toBe(false)
  })
  it.each([0,1,2])('distinguishes low clearance from hitting parked car %i', i => {
    const s = { ...startNarrowStreet(85), z: narrowStreet.map.parkedZ[i], speed: 0 }
    const close = stepNarrowStreet({ ...s, x: -0.15 }, neutral)
    expect(close.outcome).toBe('driving')
    expect(close.events).toContainEqual({ tick: 1, rule: 'clearance', parkedIndex: i })
    const hit = stepNarrowStreet({ ...s, x: 1.15 }, neutral)
    expect(hit.outcome).toBe('collision')
    expect(hit.events).toContainEqual({ tick: 1, rule: 'parked', parkedIndex: i })
    expect(narrowGaps(hit).parked).toEqual({index:i,distance:0,path:''})
    expect(stepNarrowStreet(hit, neutral)).toBe(hit)
  })
  it.each([1, 2, 43] as const)('replays the first parked car impact at tick 177 in version %i', version => {
    const record = newRecording(85, narrowStreet.scenarios.standard.id)
    expect(record.version).toBe(80)
    record.version = version
    let s = startNarrowStreet(record.seed)
    const input = { ...neutral, gas: true }
    while (s.outcome === 'driving') {
      record.inputs.push(input)
      s = stepNarrowStreet(s, input, version)
    }
    expect(s).toMatchObject({ outcome: 'collision', tick: 177, events: [{ rule: 'parked', parkedIndex: 0, tick: 177 }] })
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it.each([
    ['priority',0,[190,240,293],[7,43,79]],
    ['standard',275,[476],[5]],
    ['yield',480,[681],[3]],
  ] as const)('replays the minimum clearance for each vehicle on the %s street', (key,wait,ticks,cm)=>{
    const variant=narrowStreet.scenarios[key], record=newRecording(85,variant.id)
    let s=startNarrowStreet(85,variant)
    while(s.outcome==='driving'){
      const t=s.tick, braking=wait>0 && t>=2 && t<wait
      const steer=wait===0 ? (t<8 || t>=435 && t<439 ? -1 : t>=48 && t<52 || t>=340 && t<346 ? 1 : 0)
        : t<2 ? -1 : braking ? 0 : narrowStreetSteering(s)
      const input:Input={...neutral,gas:!braking,brake:braking,steer}
      record.inputs.push(input)
      s=stepNarrowStreet(s,input,record.version)
    }
    expect(s.outcome).toBe('finished')
    const frames=reconstruct(unpackReplay(packReplay(record))) as NarrowStreetState[]
    expect(frames.at(-1)).toEqual(s)
    const old=reconstruct({...record,version:2}).at(-1) as NarrowStreetState
    const guide=narrowStreetGuide(frames,'en')!
    const passes=s.events.filter(e=>e.closePass)
    expect(narrowIncidentTick(s)).toBe(ticks[0])
    expect(narrowIncidentTick(s,ticks[0])).toBe(ticks[1])
    expect(passes.map(e=>e.tick)).toEqual(ticks)
    const shape=collisionEngine().car
    passes.forEach((event,i)=>{
      const frame=frames[event.tick], parked=event.parkedIndex
      expect(guide.timeline.find(m=>m.key===event.rule+(parked ?? ''))?.tick).toBe(event.tick)
      expect(guide.describe(frame).message).toContain(cm[i]+' cm')
      const actor=parked===undefined ? {x:frame.oncomingX,z:frame.oncomingZ} : narrowRoad.parked[parked]
      const gap=shape.contactShape({x:frame.x,y:frame.z},frame.heading,shape,{x:actor.x,y:actor.z},0,1)!.distance
      expect(event.closePass!.gap).toBeCloseTo(gap,5)
      expect(Math.round(gap*100)).toBe(cm[i])
      const gaps=narrowGaps(frame,s.events)
      const shown=parked===undefined ? gaps.oncoming : gaps.parked
      expect(shown?.distance).toBe(event.closePass!.gap)
      if(parked!==undefined) expect(gaps.parked?.index).toBe(parked)
      expect(guide.describe(frame).reading).toContain('Gap '+cm[i]+' cm')
      expect(guide.describe(frame).message).toContain(parked===undefined ? 'oncoming car' : 'parked car '+(parked+1))
      expect(event.closePass!.speedKmh).toBeCloseTo(frame.speed*3.6)
      if (parked===undefined) expect(event.closePass!.otherSpeedKmh).toBeCloseTo(frame.oncomingSpeed*3.6)
      else expect(parked).toBe(i)
      const first=frames.find(f=>f.events.some(e=>e.rule===event.rule && e.parkedIndex===parked))!
      expect(first.tick).toBeLessThanOrEqual(event.tick)
      expect(old.events.find(e=>e.rule===event.rule && e.parkedIndex===parked)?.tick).toBe(first.tick)
      expect(first.events.find(e=>e.rule===event.rule && e.parkedIndex===parked)?.tick).toBe(first.tick)
      for (const language of ['fi','sv','en'] as const) {
        const row=eventsFor(s,language).find(e=>e.tick===event.tick && e.practiceId===variant.id)
        expect(row?.tip).toContain(cm[i]+' cm')
      }
    })
    expect(old.outcome).toBe(s.outcome)
    expect(old.events.filter(e=>e.rule==='clearance' || e.rule==='meetingSpace')).toHaveLength(passes.length)
    expect(old.events.every(e=>!e.closePass)).toBe(true)
  })
  it('accepts a safe moving pass if the driver can clear the entire row ahead of distant traffic', () => {
    let s = { ...startNarrowStreet(85), oncomingZ: -160 }
    expect(shouldWaitForOncoming(s)).toBe(false)
    let indicatedReturn = false, lowest = s.speed
    while (s.outcome === 'driving') {
      const input: Input = { ...neutral, gas: s.speed*3.6<28, steer: narrowStreetSteering(s), check: checkTraffic(s) }
      if (!s.tick) input.signal = 'left'
      if (!indicatedReturn && behindParkedRow(s)) {
        input.signal = 'right'
        indicatedReturn = true
      }
      s = stepNarrowStreet(s, input)
      lowest = Math.min(lowest, s.speed)
    }
    expect(lowest).toBeGreaterThan(0)
    expect(s).toMatchObject({ outcome: 'finished', events: [] })
  })
  it('distinguishes a close meeting from both a parked-car clearance error and a collision', () => {
    const s = { ...startNarrowStreet(85), z: 22, x: 0.5, oncomingZ: 22, speed: 0 }
    const close = stepNarrowStreet(s, neutral)
    expect(close.outcome).toBe('driving')
    expect(close.events.map(e => e.rule)).toContain('meetingSpace')
    expect(close.events.map(e => e.rule)).not.toContain('clearance')
    const clear = stepNarrowStreet({ ...s, x: 1.0 }, neutral)
    expect(clear.events.map(e => e.rule)).not.toContain('meetingSpace')
  })
  it('lets the oncoming car resume if the player pulls back into a gap', () => {
    const s = { ...startNarrowStreet(85), x: -1.05, z: 22, oncomingZ: 13, speed: 0 }
    const blocked = stepNarrowStreet(s, neutral)
    expect(blocked.braking).toBe(true)
    const clear = stepNarrowStreet({ ...blocked, x: 1.5 }, neutral)
    expect(clear.braking).toBe(false)
    expect(clear.oncomingSpeed).toBeGreaterThan(blocked.oncomingSpeed)
  })
  it('distinguishes an oncoming collision, kerb excursion and failure to return', () => {
    const s = startNarrowStreet(85)
    const hit = stepNarrowStreet({ ...s, x: s.oncomingX, z: s.oncomingZ, speed: 0 }, neutral)
    expect(hit.outcome).toBe('collision')
    expect(narrowGaps(hit).oncoming).toEqual({distance:0,path:''})
    expect(hit.events.map(e => e.rule)).toContain('oncoming')
    for (const [x, z, rule] of [[2.3,25,'edge'],[-1.3,-33,'return']] as const) {
      const wrong = stepNarrowStreet({ ...s, x, z }, neutral)
      expect(wrong.outcome).toBe('off-route')
      expect(wrong.events.map(e => e.rule)).toContain(rule)
    }
  })
})

describe('narrow street replay guide',()=>{
  it.each([true,false])('matches the nearest parked and oncoming body edges throughout the drive (wait %s)',wait=>{
    const {record,s}=drive(wait,false,false)
    const shape=collisionEngine().car
    let parkedCount=0,oncomingCount=0,nearError=0,farError=0
    for(const frame of reconstruct(record) as NarrowStreetState[]) {
      const gap=(x:number,z:number)=>Math.max(0,shape.contactShape({x:frame.x,y:frame.z},frame.heading,shape,{x,y:z},0,10)?.distance ?? Infinity)
      const {parked,oncoming}=narrowGaps(frame,s.events)
      const row=Math.min(...narrowRoad.parked.map(p=>gap(p.x,p.z)))
      for(const [shown,expected] of [[parked,row],[oncoming,gap(frame.oncomingX,frame.oncomingZ)]] as const) {
        if(!shown) {
          expect(expected).toBeGreaterThan(9.9999)
          continue
        }
        const error=Math.abs(shown.distance-expected)
        if(expected<1) nearError=Math.max(nearError,error)
        else farError=Math.max(farError,error)
        if(shown===parked) parkedCount++
        else oncomingCount++
        if(!shown.distance) continue
        const [x,z,u,v]=shown.path.slice(1).split(/ L| /).map(Number)
        expect(Math.hypot(x-u,z-v)).toBeCloseTo(shown.distance,7)
      }
    }
    // At several metres, Rapier can stop a few millimetres short of the
    // nearest corner on almost parallel faces. Sub-metre gaps display in cm.
    expect(nearError).toBeLessThan(.005)
    expect(farError).toBeLessThan(.01)
    expect(parkedCount).toBeGreaterThan(0)
    expect(oncomingCount).toBeGreaterThan(0)
  })
  it('uses the leading corner for almost parallel cars and the trailing corner for the return',()=>{
    const heading=-.0095
    const state={...startNarrowStreet(85),heading,x:-1,z:0,oncomingX:-.85,oncomingZ:-12}
    const extent=2.2*Math.cos(heading)+.9*Math.abs(Math.sin(heading))
    expect(narrowGaps(state).oncoming!.distance).toBeCloseTo(12-2.2-extent,10)
    expect(parkedRowMargin({...state,z:-13})).toBeCloseTo(13-7-2.2-extent,10)
  })

  it('shows speeds without sign details on an unsigned street',()=>{
    const start=startNarrowStreet()
    const guide=narrowStreetGuide([start],'en')!
    expect(guide.meeting).toBeUndefined()
    expect(guide.describe(start).reading).toBe('Your car · 16.2 km/h\nOncoming car · 22 km/h')
  })

  it('measures to the front corner and stops counting after each sign independently',()=>{
    const start=startNarrowStreet(85,narrowStreet.scenarios.yield)
    const guide=narrowStreetGuide([start],'en')!
    const read=(z:number,heading:number,oncomingZ:number)=>
      guide.describe({...start,z,heading,oncomingZ}).reading.split('\n')
    const [own,opposing]=read(24,Math.PI/6,-33)
    expect(own).toContain('To sign 64 cm · B4 Give way to oncoming traffic')
    expect(opposing).toContain('To sign 80 cm · B3 Priority over oncoming traffic')
    const passed=read(23,0,-33)
    expect(passed[0]).not.toContain('To sign')
    expect(passed[0]).toContain('B4 Give way')
    expect(passed[1]).toBe(opposing)
    const otherPassed=read(24,Math.PI/6,-32)
    expect(otherPassed[0]).toBe(own)
    expect(otherPassed[1]).not.toContain('To sign')
  })

  it.each(['fi','sv','en'] as const)('shows missing checks and joins advice for the same tick in %s',language=>{
    const {s,record}=drive(true,false,false,narrowStreet.scenarios.priority)
    const frames=reconstruct(unpackReplay(packReplay(record))) as NarrowStreetState[]
    const guide=narrowStreetGuide(frames,language)!
    expect(guide.title).toContain('B3')
    expect(guide.checks.map(c=>c.key)).toEqual(['missing-outMirror','missing-outShoulder','missing-backMirror','missing-backShoulder'])
    expect(guide.checks.every(c=>c.tick===undefined && c.missing.length>0)).toBe(true)
    for(const key of ['moved','returned']) {
      const {tick}=guide.observations.find(m=>m.key===key)!
      const faults=eventsFor(s,language).filter(e=>e.tick===tick)
      expect(faults).toHaveLength(3)
      expect(guide.describe(frames[tick]).message).toBe(faults.map(e=>e.tip).join(' '))
    }
    const waiting=guide.observations.find(m=>m.key==='waiting')!
    expect(guide.describe(frames[waiting.tick]).label).toContain('B4')
    expect(guide.observations.some(m=>m.key==='braking')).toBe(false)
  })

  it('marks the first safe passing moment and only credits checks within their windows',()=>{
    const {record}=drive(true,true,true,narrowStreet.scenarios.yield)
    record.inputs[8]={...record.inputs[8],check:'shoulder-right'}
    const frames=reconstruct(record) as NarrowStreetState[]
    const guide=narrowStreetGuide(frames,'en')!
    const tick=(key:string)=>guide.observations.find(m=>m.key===key)!.tick
    expect(guide.title).toContain('B4')
    expect(guide.describe(frames[0]).message).toContain('B4')
    expect(tick('passed')).toBeLessThan(tick('moved'))
    expect(shouldWaitForOncoming(frames[tick('passed')-1])).toBe(true)
    expect(shouldWaitForOncoming(frames[tick('passed')])).toBe(false)
    expect(tick('cleared')).toBeLessThan(tick('returned'))
    const cleared=tick('cleared')
    expect(parkedRowMargin(frames[cleared-1])).toBeLessThanOrEqual(0)
    expect(parkedRowMargin(frames[cleared])).toBeGreaterThan(0)
    expect(guide.describe(frames[cleared-1]).reading).toContain('Distance until rear clears')
    expect(guide.describe(frames[tick('returned')]).reading).toContain('Rear past the row')
    const shoulder=guide.checks.find(c=>c.key==='backShoulder')!
    expect(shoulder.tick).toBeGreaterThan(tick('moved'))
    expect(shoulder.tick).toBeLessThan(tick('returned'))
    expect(frames[shoulder.tick!].gaze).toBe('shoulder-right')
  })
})

describe('priority signs at the narrowing', () => {
  const {priority, yield:giveWay} = narrowStreet.scenarios
  it.each([5,85,9000])('holds the B4 car outside the narrowing and releases it after a clean B3 pass, seed %i', seed => {
    const {s,record} = drive(true,true,true,priority,seed)
    expect(s).toMatchObject({outcome:'finished',events:[]})
    const frames = reconstruct(unpackReplay(packReplay(record))) as NarrowStreetState[]
    expect(frames.at(-1)).toEqual(s)
    const hold = frames.findIndex(f => f.yieldingAtSign && !f.oncomingSpeed)
    expect(hold).toBeGreaterThan(0)
    expect(frames[hold].oncomingZ+2.2).toBeLessThan(narrowRoad.meetings.get(priority.id)!.oncoming.z)
    expect(debugTraffic(frames[hold])[0].action).toContain('Odottaa B4')
    const clear = frames.findIndex((f,i) => i>hold && !f.yieldingAtSign)
    expect(clear).toBeGreaterThan(hold+60)
    expect(frames.slice(hold,clear).every(f => f.oncomingZ === frames[hold].oncomingZ)).toBe(true)
    expect(frames[clear].returning).toBe(true)
    expect(frames[clear].oncomingSpeed).toBeGreaterThan(0)
  })

  it('lets the learner yield at B4 and identifies a forced brake when the learner does not yield', () => {
    const safe = drive(true,true,true,giveWay)
    expect(safe.s).toMatchObject({outcome:'finished',events:[]})
    expect(reconstruct(safe.record).at(-1)).toEqual(safe.s)
    const rush = drive(false,true,true,giveWay)
    const errors = eventsFor(rush.s).filter(e => e.section.includes('B4'))
    expect(errors).toHaveLength(1)
    const frames = reconstruct(unpackReplay(packReplay(rush.record))) as NarrowStreetState[]
    expect(frames[errors[0].tick]).toMatchObject({braking:true,events:[{rule:'signedYield'}]})
    expect(narrowIncidentTick(rush.s)).toBe(errors[0].tick)
    expect(narrowIncidentTick(rush.s,errors[0].tick)).toBe(rush.s.tick)
    expect(frames.at(-1)).toEqual(rush.s)
    expect(rush.s.outcome).toBe('collision')
    const farAway = {...startNarrowStreet(85,giveWay),oncomingZ:-160}
    expect(shouldWaitForOncoming(farAway)).toBe(false)
  })

  it('keeps an oncoming car moving when the B3 learner stops before entering', () => {
    let s = startNarrowStreet(85,priority)
    const startZ = s.oncomingZ
    while (s.oncomingZ < s.z+5 && s.tick < 1500) s = stepNarrowStreet(s,{...neutral,brake:true})
    expect(s.oncomingZ).toBeGreaterThan(s.z+4.4)
    expect(s.oncomingZ).toBeGreaterThan(startZ)
    expect(s).toMatchObject({outcome:'driving',events:[]})
  })

  it('warns a B3 learner and records a conflict if the other car is already in the narrowing', () => {
    const approach = {...startNarrowStreet(85,priority),oncomingZ:-11}
    expect(shouldWaitForOncoming(approach)).toBe(true)
    const s = stepNarrowStreet({...approach,x:-1.05,z:0},neutral)
    expect(s.events).toContainEqual({tick:1,rule:'blockedPass',parkedIndex:undefined})
    expect(s.yieldingAtSign).toBe(false)
    expect(eventsFor(s).find(e => e.section.includes('B3'))).toBeDefined()
  })

  it.each([[priority,'B3','B4'],[giveWay,'B4','B3']] as const)('faces each sign toward its own approach', (variant,player,other) => {
    const layout = narrowRoad.meetings.get(variant.id)!
    expect(layout.player).toMatchObject({code:player,yaw:0})
    expect(layout.oncoming).toMatchObject({code:other,yaw:Math.PI})
    const signs = debugNetwork(startNarrowStreet(85,variant)).filter(shape => shape.kind === 'meeting-sign')
    expect(signs.map(s => s.code)).toEqual([player,other])
    expect(debugNetwork(startNarrowStreet()).some(shape => shape.kind === 'meeting-sign')).toBe(false)
  })
})
