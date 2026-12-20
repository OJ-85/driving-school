import { beforeAll, describe, expect, it } from 'vitest'
import { leftTurnDraft,turnLimits,turnCarLength } from '../src/content/authored-turns'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { assess, eventsFor } from '../src/learning/assessment'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { leftTurn, startLeftTurn, stepLeftTurn, type LeftTurnState } from '../src/sim/left-turn'
import { authoredRecording, newRecording, reconstruct, startRecording, type Recording } from '../src/sim/replay'
import { HZ, neutral, type Input } from '../src/sim/vehicle'
import { protectedTurnLights } from '../src/sim/traffic-lights'
import { junctionNetwork } from '../src/content/road-scenarios'
import { turnCue } from '../src/view/exercises'
import { leftTurnGuide, leftTurnIncidentTick, oncomingGap } from '../src/view/left-turn-guide'
import { oncomingBadges } from '../src/view/oncoming-badges'
import { leftTurnFraming } from '../src/view/world-views'

beforeAll(prepareCollisions)

function drive(waitTicks: number, prepare = true, version: Recording['version'] = 36,
  variant: keyof typeof leftTurn.scenarios = 'standard', edited?: Recording) {
  const record = edited ?? newRecording(85, leftTurn.scenarios[variant].id)
  record.version = version
  let s = startRecording(record) as LeftTurnState
  let cross: LeftTurnState | undefined
  while (s.outcome === 'driving') {
    const cue = turnCue(s)
    const input: Input = { ...neutral, gas: s.tick >= waitTicks, brake: s.tick < waitTicks,
      steer: cue.startsWith('Ohjaa vasemmalle') ? -1 : cue.startsWith('Ohjaa oikealle') ? 1 : 0 }
    if (prepare && s.tick === 2) input.signal = 'left'
    if (prepare && s.tick === 5) input.check = 'mirror-left'
    if (prepare && s.tick === 10) input.check = 'shoulder-left'
    record.inputs.push(input)
    s = stepLeftTurn(s, input, version)
    if (!cross && s.x <= leftTurn.map.laneX) cross = s
  }
  return { s, cross, record }
}

describe('left turn across oncoming traffic', () => {
  it.each([
    ['standard',false,22,0,250,22], ['standard',false,234,1,559,39], ['protected',false,14,0,222,7],
    ['standard',true,88,1,414,44], ['protected',true,24,0,259,14],
  ] as const)('measures a pass in %s (edited %s) after %i ticks', async (variant,edited,delay,actor,tick,cm) => {
    const source = edited ? authoredRecording({...leftTurnDraft(variant),firstDistanceM:32,oncomingGapM:25})
      : newRecording(85,leftTurn.scenarios[variant].id)
    expect(source.version).toBe(edited ? 79 : 78)
    const {s,record} = drive(delay,true,source.version,variant,source)
    expect(s.outcome).toBe('finished')
    const passes = s.events.filter(event => event.closePass)
    expect(passes).toHaveLength(1)
    expect(passes[0]).toMatchObject({tick,actor,rule:'nearMiss'})
    const packed = packReplay(record)
    const frame = (await playRecording(packed,tick)).state as LeftTurnState
    const shapes = collisionEngine()
    const gap = shapes.car.contactShape({x:frame.x,y:frame.z},frame.heading,shapes.car,
      {x:leftTurn.map.laneX,y:frame.traffic[actor].z},Math.PI,1)!.distance
    expect(passes[0].closePass!.gap).toBeCloseTo(gap,5)
    expect(Math.round(gap*100)).toBe(cm)
    expect(passes[0].closePass!.speedKmh).toBeCloseTo(frame.speed*3.6)
    for (const [language,suffix] of [['fi',(actor+1)+'. auto'],['sv','bil '+(actor+1)],['en','car '+(actor+1)]] as const) {
      const row = eventsFor(s,language).find(event => event.tick===tick && event.severity==='vaaratilanne')
      expect(row?.title).toContain(suffix)
      expect(row?.tip).toContain(cm+' cm')
      expect(row?.tip).toContain(Math.round(frame.speed*3.6)+' km/h')
      expect(row?.practiceId).toBe(record.scenarioId)
      const guide=leftTurnGuide(reconstruct(record),language)!
      expect(guide.timeline.find(m=>m.key==='nearMiss')).toMatchObject({tick,actor,label:row?.title})
      expect(guide.describe(frame).message).toContain(cm+' cm')
      expect(leftTurnIncidentTick(s,tick-1)).toBe(tick)
      expect(guide.describe(frame).message).toContain(language==='fi' ? (actor+1)+'. auton' : language==='sv' ? 'bil '+(actor+1) : 'car '+(actor+1))
      const rows=guide.describe(frame).reading.split('\n')
      expect(rows[actor+1]).toContain(cm+' cm')
      expect(rows[2-actor]).not.toContain(cm+' cm')
    }
    expect((await playRecording(packed)).state).toEqual(s)
    const old = reconstruct({...record,version:edited ? 18 : 7}).at(-1) as LeftTurnState
    expect(old.events).toEqual(s.events.filter(event => !event.closePass && event.rule!=='speed'))
    expect(old.traffic).toEqual(s.traffic)
    expect(leftTurnGuide(reconstruct({...record,version:edited ? 18 : 7}),'fi')!.timeline.some(m=>m.key==='nearMiss')).toBe(false)
    expect(old.x).toBe(s.x)
  })
  it.each([[0,0],[240,1]])('records contact without a near miss after %i ticks', (delay,actor) => {
    const {s} = drive(delay)
    expect(s.outcome).toBe('collision')
    expect(s.events.find(event=>event.rule==='contact')?.actor).toBe(actor)
    expect(s.events.some(event=>event.closePass)).toBe(false)
  })
  it('rejects mismatched left-turn recording headers', () => {
    const original = newRecording(85,leftTurn.scenarios.standard.id)
    const edited = authoredRecording(leftTurnDraft('protected'))
    for (const invalid of [{...original,version:37},{...edited,version:36},{...edited,authored:undefined},
      {...original,trafficDensity:'busy'},{...original,scenarioId:'koivula-cycle-turn'},{...edited,scenarioId:original.scenarioId}])
      expect(()=>startRecording(invalid)).toThrow()
  })
  it('protects the left arrow from both oncoming and cross traffic throughout its cycle', () => {
    for (let second=0; second<42; second++) {
      const lights = protectedTurnLights(second*HZ,0)
      expect(Object.values(lights).filter(light => light !== 'red').length).toBeLessThanOrEqual(1)
    }
    expect(protectedTurnLights(0,0).oncoming).toBe('green')
    expect(protectedTurnLights(13*HZ,0).player).toBe('red-amber')
    expect(protectedTurnLights(14*HZ,0).player).toBe('green')
    expect(protectedTurnLights(22*HZ,0).player).toBe('amber')
    expect(protectedTurnLights(28*HZ,0).cross).toBe('green')
  })
  it('turns on its own arrow beside stopped oncoming traffic and replays the same outcome', () => {
    const {s,cross,record} = drive(9*HZ,true,7,'protected')
    expect(s).toMatchObject({outcome:'finished',events:[]})
    expect(cross!.traffic[1].z+2.2).toBeLessThanOrEqual(-junctionNetwork.lineZ + 0.00001)
    expect(cross!.traffic[1].speed).toBeLessThan(0.1)
    expect(assess(s,'en').scores.map(row=>row.strength)).toContain('You followed the left-turn arrow and checked your blind spot.')
    expect(protectedTurnLights(cross!.tick, cross!.signalOffsetSeconds!).player).toBe('green')
    expect(reconstruct(record).at(-1)).toEqual(s)
    const violation = drive(0,true,7,'protected')
    const event = violation.s.events.find(e => e.rule === 'redLight')!
    expect(protectedTurnLights(event.tick,violation.s.signalOffsetSeconds!).player).toBe('red')
    expect(reconstruct(violation.record).at(-1)).toEqual(violation.s)
  })
  it('evaluates yellow at the change using the leading corner of the turning vehicle', () => {
    const start = startLeftTurn(85,leftTurn.scenarios.protected)
    const heading = -0.07
    const limit = junctionNetwork.lineZ + 2.2*Math.cos(heading) + 0.9*Math.abs(Math.sin(heading))
    const onset = (22 - start.signalOffsetSeconds!) * HZ
    const near = {...start, heading, z:limit+0.01, tick:onset-1, traffic:[]}
    expect(stepLeftTurn(near,neutral)).toMatchObject({amberCommitted:true,events:[]})
    const afterChange = stepLeftTurn({...near,tick:onset,amberCommitted:false},neutral)
    expect(afterChange.events.map(e => e.rule)).toContain('amberLight')
    expect(stepLeftTurn({...near,tick:(13-start.signalOffsetSeconds!)*HZ},neutral).events.map(e => e.rule)).toContain('redLight')
  })
  it('can use the gap between the two cars and end aligned in the westbound lane', () => {
    const { s, cross, record } = drive(100)
    expect(s, JSON.stringify(s)).toMatchObject({ outcome: 'finished', signal: 'off', events: [] })
    expect(cross!.traffic[0].z).toBeGreaterThan(cross!.z + 4)
    expect(cross!.traffic[1].z).toBeLessThan(cross!.z - 4)
    expect(s.z).toBeGreaterThan(-3.2)
    expect(s.z).toBeLessThan(-0.9)
    expect(assess(s,'sv').scores.map(row=>row.strength)).toContain('Du kontrollerade spegeln och döda vinkeln före svängen.')
    expect(assess(s,'en').scores.map(row=>row.strength)).toContain('You checked your mirror and blind spot before turning.')
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it('also allows waiting until both oncoming cars have passed', () => {
    const { s, cross } = drive(620)
    expect(s).toMatchObject({ outcome: 'finished', events: [] })
    expect(cross!.traffic[1].z).toBeGreaterThan(cross!.z + 4)
  })
  it.each([[0,0],[300,1]])('waiting %i ticks conflicts with car index %i', (wait, actor) => {
    const { s, record } = drive(wait)
    const event = s.events.find(e => (e.rule === 'yield' || e.rule === 'contact') && e.actor === actor)
    expect(event, JSON.stringify(s)).toBeDefined()
    const frame = reconstruct(record)[event!.tick] as LeftTurnState
    expect(frame.traffic[actor].brakingForPlayer || frame.outcome === 'collision').toBe(true)
    expect(frame.events.find(e => e.rule === event!.rule && e.actor === actor)).toEqual(event)
    expect(s.events.filter(e => e.rule === event!.rule && e.actor === actor)).toHaveLength(1)
  })
  it.each([[0, 0, 198], [240, 1, 560]])('replays contact after a %i-tick wait with actor %i at tick %i', (delay, actor, tick) => {
    for (const version of [1, 2] as const) {
      const { record, s } = drive(delay, true, version)
      expect(s).toMatchObject({ tick, outcome: 'collision' })
      expect(s.events).toContainEqual({ rule: 'contact', actor, tick })
      const frames = reconstruct(record)
      expect(frames[tick - 1].outcome).toBe('driving')
      expect(frames[tick]).toEqual(s)
    }
  })
  it('assesses mirror, blind spot and indicator separately on a clear turn', () => {
    expect(drive(100, false).s.events.map(e => e.rule).sort()).toEqual(['mirror','shoulder','signal'])
  })
  it('identifies wide positioning independently of a wrong exit or crossing the kerb', () => {
    const start = startLeftTurn(85)
    const wide = stepLeftTurn({ ...start, z: 3.2, x: 2.8, heading: -0.13 }, neutral)
    expect(wide.events.map(e => e.rule)).toContain('position')
    expect(wide.outcome).toBe('driving')
    for (const [x,z,rule] of [[5,2,'route'],[-5,2,'route'],[-5,-6,'route'],[1.4,-7,'laneArrow']] as const) {
      const approach = { ...start, x, z }
      const wrong = stepLeftTurn(approach, neutral)
      expect(wrong.outcome).toBe('off-route')
      expect(wrong.events.at(-1)?.rule).toBe(rule)
      expect(stepLeftTurn(approach, neutral,4).events.at(-1)?.rule).toBe('route')
    }
  })
  it('queues behind the blocked lead car and lets both resume when the player clears', () => {
    let s = startLeftTurn(85)
    s = { ...s, x: leftTurn.map.laneX, z: -1.85, heading: -Math.PI / 2, gear: 'P', speed: 0 }
    for (let i = 0; i < 1200; i++) {
      s = stepLeftTurn(s, neutral)
      expect(s.traffic[0].z - s.traffic[1].z).toBeGreaterThanOrEqual(5.39)
    }
    expect(s.outcome).toBe('driving')
    expect(s.traffic.map(car => car.speed)).toEqual([0,0])
    expect(s.events.filter(e => e.rule === 'yield').map(e => e.actor)).toEqual([0])
    s = { ...s, x: -10 }
    for (let i = 0; i < 180; i++) s = stepLeftTurn(s, neutral)
    expect(s.traffic.every(car => car.speed > 0)).toBe(true)
  })
  it('records actual overlap independently of braking and holds the last collision frame', () => {
    const start = startLeftTurn(85)
    const traffic = start.traffic.map((actor,i) => ({ ...actor, z: i === 0 ? 0 : -40 }))
    const hit = stepLeftTurn({ ...start, x: leftTurn.map.laneX, z: 0, heading: -Math.PI / 2, traffic }, neutral)
    expect(hit.outcome).toBe('collision')
    expect(hit.events).toContainEqual({ rule: 'contact', actor: 0, tick: 1 })
    expect(stepLeftTurn(hit, neutral)).toBe(hit)
  })
})

describe('left-turn replay guide',()=>{
  function checkFraming(frames:LeftTurnState[]) {
    for(const [w,h] of [[320,256],[295,249],[390,405],[415,774],[910,768]]) {
      let margin=Infinity,previousHeight=Infinity,zoom=0
      for(const frame of frames) {
        const view=leftTurnFraming(frame,w,h,51)
        const span=2*view.height*Math.tan(51*Math.PI/360)
        const unit=span/h
        const badges=oncomingBadges(frame,unit)
        const check=(x:number,z:number,r:number,y:number)=>{
          const scale=(1-y/view.height)*unit
          margin=Math.min(margin,(x-view.x-r)/scale+w/2-Math.min(w/2,240),
            w/2-(x-view.x+r)/scale,h/2-(Math.abs(z-view.z)+r)/scale)
        }
        check(frame.x,frame.z,2.6,1.8)
        for(const [index,b] of badges.entries()) {
          if(b.z>leftTurn.spawn.z) continue
          check(leftTurn.map.laneX,b.z,2.6,1.8)
          check(b.x,b.z,b.radius,0)
          margin=Math.min(margin,b.radius/unit-8.9,Math.hypot(b.x-frame.x,b.z-frame.z)-b.radius-2.6)
          if(index) margin=Math.min(margin,Math.hypot(b.x-badges[0].x,b.z-badges[0].z)-2*b.radius)
        }
        if(previousHeight!==Infinity) zoom=Math.max(zoom,Math.abs(view.height-previousHeight))
        previousHeight=view.height
      }
      expect(margin,w+'×'+h).toBeGreaterThan(0)
      expect(zoom).toBeLessThan(.2)
    }
  }
  it.each([['standard',0],['standard',234],['standard',620],['protected',540]] as const)(
    'keeps the approach, number markers and turn in view for %s after %i ticks',(variant,delay)=>{
      checkFraming(reconstruct(drive(delay,true,36,variant).record) as LeftTurnState[])
    })
  it('separates numbered markers for a tight queue at the farthest editable start',()=>{
    const record=authoredRecording({...leftTurnDraft('standard'),oncomingGapM:1,
      firstDistanceM:turnLimits.oncomingDistance-turnCarLength-1})
    checkFraming([startRecording(record) as LeftTurnState])
  })
  function replay(record:Recording,language:'fi'|'sv'|'en'='en') {
    const frames=reconstruct(record) as LeftTurnState[]
    const guide=leftTurnGuide(frames,language)!
    const tick=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
    return {frames,guide,tick}
  }
  it('distinguishes the two cars and both accepted mirror choices',()=>{
    const {record}=drive(620)
    for(const mirror of ['mirror-center','mirror-left'] as const) {
      record.inputs[5].check=mirror
      const {frames,guide,tick}=replay(record)
      expect(tick('mirrorCheck')).toBe(6)
      expect(tick('shoulderCheck')).toBe(11)
      expect(tick('indicate')).toBe(3)
      expect(guide.describe(frames[6]).label).toMatch(mirror==='mirror-center' ? /Interior/ : /Left/)
      expect(tick('cleared0')).toBeLessThan(tick('cleared1'))
      const cleared=guide.describe(frames[tick('cleared0')])
      expect(cleared.message).toMatch(/second car is 36 m away.*29\.9 km\/h/)
      expect(cleared.reading).toContain('Car 2 · 29.9 km/h · To junction 36 m')
      expect(guide.describe(frames[tick('cleared1')-1]).message).toContain('already in the junction')
      expect(guide.describe(frames[tick('cleared1')]).message).toContain('Both oncoming cars have cleared')
      expect(guide.describe(frames[tick('cleared1')+1]).message).toContain('Both oncoming cars have cleared')
      expect(guide.describe(frames[tick('turn')]).reading).toContain(mirror==='mirror-center' ? 'Interior mirror' : 'Left side mirror')
      expect(guide.observations.map(m=>m.key)).toEqual(['cleared0','cleared1','turn','complete'])
      expect(guide.timeline.some(m=>m.key.startsWith('arrow-') || m.key==='line')).toBe(false)
    }
  })
  it.each([[0,1,'3 m','28.8 km/h'],[240,2,'5.5 m','29.9 km/h']] as const)(
    'compares the conflict after a %i-tick wait with the recorded turn start',(wait,number,distance,speed)=>{
      const {record,s}=drive(wait,false)
      const {frames,guide,tick}=replay(record)
      expect(s.eventTick).toBe(tick('turn'))
      expect(leftTurnIncidentTick(s)).toBe(tick('yield'))
      expect(leftTurnIncidentTick(s,tick('yield'))).toBe(tick('contact'))
      expect(leftTurnIncidentTick(s,tick('contact'))).toBeUndefined()
      const initial=guide.describe(frames[tick('turn')])
      expect(initial.reading).toContain('Car '+number+' · '+speed+' · To junction '+distance)
      expect(initial.message).not.toContain('had to brake')
      const brake=guide.describe(frames[tick('yield')])
      expect(brake.message).toContain('Car '+number+' had to brake.')
      expect(brake.message).toContain(distance+' from the junction at '+speed)
      expect(brake.reading).not.toContain('To junction '+distance+' · Braking')
      const contact=guide.describe(frames[tick('contact')])
      expect(contact.message).toContain('You collided with car '+number)
      expect(contact.message).toContain(distance+' from the junction at '+speed)
    })
  it('distinguishes a car already in the junction from one approaching and keeps the clearance marker useful',()=>{
    const {record,s}=drive(22,false)
    const {guide,tick,frames}=replay(record)
    expect(leftTurnIncidentTick(s)).toBe(tick('nearMiss'))
    expect(guide.describe(frames[tick('nearMiss')]).message).toContain('already in the junction at 28.8 km/h')
    expect(tick('cleared0')).toBeGreaterThan(tick('nearMiss'))
    expect(guide.describe(frames[tick('cleared0')]).message).toContain('second car is 36 m away')
    const old=reconstruct({...record,version:7}).at(-1) as LeftTurnState
    expect(leftTurnIncidentTick(old)).toBeUndefined()
  })
  it('retains the first late glance and every finding at the start of the turn',()=>{
    const {record}=drive(100,false)
    const t=replay(record).tick('turn')
    record.inputs[t-1].check='mirror-left'
    record.inputs[t].check='shoulder-left'
    const {frames,guide,tick}=replay(record)
    expect(tick('lateMirror')).toBe(t)
    expect(tick('lateShoulder')).toBe(t+1)
    expect(guide.describe(frames[t]).reading).toContain('Left side mirror · At turn start\nOver the left shoulder · Not checked yet')
    expect(guide.describe(frames[t+1]).reading).toContain('Over the left shoulder · 0.02 s after')
    expect(guide.describe(frames[t+1]).message).toContain('already started')
    const findings=eventsFor(frames.at(-1)!,'en').filter(e=>e.tick===t)
    expect(findings).toHaveLength(3)
    for(const event of findings) expect(guide.describe(frames[t]).message).toContain(event.tip)
  })
  it.each([0,22,234,240,620])('matches both physical gaps through a turn after %i ticks',wait=>{
    const {frames}=replay(drive(wait).record)
    const {car}=collisionEngine()
    let error=0
    for(const frame of frames) for(const [index,other] of frame.traffic.entries()) {
      const hit=car.contactShape({x:frame.x,y:frame.z},frame.heading,car,{x:leftTurn.map.laneX,y:other.z},Math.PI,10)
      const gap=oncomingGap(frame,index)
      if(!hit) {
        expect(gap?.distance ?? Infinity).toBeGreaterThan(9.9999)
        continue
      }
      error=Math.max(error,Math.abs(gap!.distance-Math.max(0,hit.distance)))
      if(gap!.distance>0) {
        const [x,z,u,v]=gap!.path.slice(1).split(/ L| /).map(Number)
        expect(Math.hypot(u-x,v-z)).toBeCloseTo(gap!.distance,7)
      } else expect(gap!.path).toBe('')
    }
    expect(error).toBeLessThan(.005)
  })
  it('distinguishes braking for the learner from braking behind the lead car',()=>{
    const start=startLeftTurn(85)
    let frame:LeftTurnState={...start,x:leftTurn.map.laneX,z:-1.85,heading:-Math.PI/2,gear:'P',speed:0}
    const frames=[frame]
    while(!frame.traffic[1].brakingForLead && frame.tick<1200) {
      frame=stepLeftTurn(frame,neutral)
      frames.push(frame)
    }
    const guide=leftTurnGuide(frames,'en')!
    const forced=frames.find(f=>f.traffic[0].brakingForPlayer)!
    expect(guide.describe(forced).reading).toMatch(/Car 1 .*Braking for you/)
    expect(guide.describe(frame).reading).toMatch(/Car 2 .*Braking for the car ahead/)
    expect(guide.describe(frame).reading).toMatch(/Car 1 .*Stopped/)
    expect(guide.timeline.filter(m=>m.key==='yield').map(m=>m.actor)).toEqual([0])
  })
  it.each([[0,0,198],[240,1,560]])('locates contact after %i ticks with the correct car',(wait,actor,at)=>{
    const {record}=drive(wait)
    const {guide,tick,frames}=replay(record)
    expect(tick('contact')).toBe(at)
    const hit=frames[at]
    expect(guide.describe(hit).reading.split('\n')[actor+1]).toContain('Gap 0 cm')
    const traffic=hit.traffic.map((c,i)=>i===actor ? c : {...c,z:hit.traffic[actor].z-8})
    expect(oncomingGap({...hit,traffic},1-actor)!.distance).toBeGreaterThan(0)
    expect(guide.timeline.find(m=>m.key==='contact')?.actor).toBe(actor)
    expect(guide.timeline.some(m=>m.key==='nearMiss')).toBe(false)
    expect(guide.timeline.every(m=>m.tick<=at)).toBe(true)
  })
  it('shows the arrow at entry without treating the waiting car as a yield violation',()=>{
    const {record}=drive(9*HZ,true,36,'protected')
    const {guide,tick,frames}=replay(record)
    expect(tick('arrow-red')).toBe(0)
    expect(tick('arrow-red-amber')).toBe(480)
    expect(tick('arrow-green')).toBe(540)
    const reading=(key:string)=>guide.describe(frames[tick(key)]).reading
    expect(reading('arrow-red-amber')).toContain('Braking for the light')
    expect(reading('arrow-green')).toContain('Waiting at the light')
    expect(reading('arrow-green')).toContain('To stop line 12.7 m')
    expect(reading('line')).not.toContain('To stop line')
    expect(reading('turn')).toMatch(/Car 2 .*Waiting at the light .*Gap/)
    expect(frames.some(f=>guide.describe(f).reading.includes('Braking for you'))).toBe(false)
    expect(tick('line')).toBeGreaterThan(tick('arrow-green'))
    expect(guide.describe(frames[tick('line')]).label).toContain('Green')
    expect(guide.timeline.some(m=>m.key==='yield' || m.key==='cleared1')).toBe(false)
    expect(guide.describe(frames.at(-1)!).message).toContain('followed the left-turn arrow')
  })
  it('distinguishes the crossing from a red light fault and uses the edited starting phase',()=>{
    const {record}=drive(0,true,36,'protected')
    const {guide,tick,frames}=replay(record)
    expect(tick('redLight')).toBe(tick('line'))
    expect(leftTurnIncidentTick(frames.at(-1)!)).toBe(tick('line'))
    expect(leftTurnIncidentTick(frames.at(-1)!,tick('line'))).toBe(tick('yield'))
    expect(guide.describe(frames[tick('line')]).message).not.toContain('When you started turning')
    expect(guide.describe(frames[tick('line')]).label).toContain('Red')
    const edited=authoredRecording({...leftTurnDraft('protected'),initialArrow:'green'})
    const rerun=replay(drive(0,true,37,'protected',edited).record)
    expect(rerun.tick('arrow-green')).toBe(0)
    expect(rerun.guide.timeline.some(m=>m.key==='redLight')).toBe(false)
  })
  it('labels the same leading corner on amber even when braking was no longer possible',()=>{
    const start=startLeftTurn(85,leftTurn.scenarios.protected)
    const before={...start,z:junctionNetwork.lineZ+2.21,tick:17*HZ-1}
    const after=stepLeftTurn(before,neutral)
    expect(after.amberCommitted).toBe(true)
    const events=leftTurnGuide([before,after],'en')!.timeline
    expect(events.find(m=>m.key==='line')).toMatchObject({tick:after.tick,label:'Crossed the stop line · Amber'})
    expect(events.some(m=>m.key==='amberLight')).toBe(false)
  })
})
