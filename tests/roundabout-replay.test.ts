import {beforeAll,expect,it} from 'vitest'
import {PerspectiveCamera,Vector3} from 'three'
import {packReplay,unpackReplay} from '../src/learning/history'
import {collisionEngine,prepareCollisions} from '../src/sim/collisions'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {stepRoundabout,type RoundaboutState} from '../src/sim/roundabout'
import {circulatingPose,roundabout,roundaboutSteering} from '../src/sim/roundabout-road'
import {bodyPoint,neutral,type Input} from '../src/sim/vehicle'
import {roundaboutGuide} from '../src/view/roundabout-guide'
import {roundaboutCue} from '../src/view/exercises'
import {roundaboutNetwork} from '../src/content/road-scenarios'
import {recordedTrace} from '../src/view/recorded-trace'
import {roundaboutReplay} from '../src/view/roundabout-replay'
import {roundaboutGap,toYieldMarkings} from '../src/view/roundabout-measurements'
import {aboveFocus,roundaboutFraming} from '../src/view/world-views'

beforeAll(prepareCollisions)

function drive(variant:keyof typeof roundabout.scenarios,delay:number,mode:'normal'|'early'|'skip'='normal') {
  const record=newRecording(85,roundabout.scenarios[variant].id)
  let s=startRecording(record) as RoundaboutState
  let signalled=false
  const prompt=variant==='first' ? 'approach' : variant==='third' ? 'past-second' : 'past-first'
  while(s.outcome==='driving') {
    const input:Input={...neutral,steer:roundaboutSteering(s)}
    if(s.dual) {
      input.gas=s.speed<4.2
      if(mode!=='skip' && s.tick===delay+8) input.check='mirror-right'
      if(mode!=='skip' && s.tick===delay+20) input.check='shoulder-right'
      const angle=Math.atan2(s.x,s.z)
      if(s.tick===delay+26 || (s.dual.outerAt!==null && angle>1.65 && angle<2.35 && s.signal!=='right')) input.signal='right'
    } else {
      input.brake=s.tick<delay
      // Preserve the full-throttle contact and close-pass trajectories.
      input.gas=!input.brake && (delay===0 || delay===24 || s.speed*3.6<27)
      if(s.tick<12) input.look=-1
      if(!signalled && mode!=='skip' && (mode==='early' || s.phase===prompt)) {
        input.signal='right'
        signalled=true
      }
    }
    record.inputs.push(input)
    s=stepRoundabout(s,input,record.version)
  }
  const frames=reconstruct(unpackReplay(packReplay(record))) as RoundaboutState[]
  const replay=roundaboutReplay(frames)!
  const tick=(key:typeof replay.timeline[number]['key'])=>replay.timeline.find(m=>m.key===key)?.tick
  return {record,frames,end:s,replay,tick}
}

it.each(['first','standard','third','twoLane'] as const)(
  'holds the overhead view from the start to the %s exit, including extra laps',variant=>{
    const {frames,end}=drive(variant,variant==='twoLane' ? 2300 : 230)
    expect(end.outcome).toBe('finished')
    for(const [width,height] of [[320,256],[295,249],[390,405],[415,774],[910,768]]) {
      const {x,z,height:altitude}=roundaboutFraming(frames[0],width,height,51)
      const camera=new PerspectiveCamera(51,width/height,.1,350)
      camera.up.set(0,0,-1)
      camera.position.set(x,altitude,z)
      camera.lookAt(x,0,z)
      camera.updateMatrixWorld()
      let margin=Infinity,drift=0
      const point=new Vector3()
      for(const frame of frames) {
        const view=roundaboutFraming(frame,width,height,51)
        drift=Math.max(drift,Math.abs(view.x-x),Math.abs(view.z-z),Math.abs(view.height-altitude))
        for(const lateral of [-1.08,1.08]) for(const along of [-2.32,2.32]) {
          const corner=bodyPoint(frame,lateral,along)
          for(const y of [0,1.8]) {
            point.set(corner.x,y,corner.z).project(camera)
            margin=Math.min(margin,(1-Math.abs(point.x))*width/2,(1+point.y)*height/2,(1-point.y)*height/2-70)
          }
        }
      }
      expect(drift).toBe(0)
      expect(margin).toBeGreaterThan(0)
    }
  })

it.each(['first','standard','third'] as const)('tracks the whole circulating car across the %s entrance',variant=>{
  const {frames,tick}=drive(variant,300)
  const passing=tick('passing')!,passed=tick('passed')!
  const corners=frames.map(s=>{
    const pose=circulatingPose(s.trafficDistance)
    return [-2.2,2.2].flatMap(z=>[-0.9,0.9].map(x=>bodyPoint(pose,x,z).x))
  })
  expect(passing).toBe(corners.findIndex(xs=>Math.max(...xs)>=0))
  const edge=roundaboutNetwork.approach.incoming.width+roundabout.map.extraWidth
  expect(passed).toBe(corners.findIndex(xs=>Math.min(...xs)>edge))
  expect(passed).toBeLessThan(tick('entry')!)
  const prompt=(i:number,coach=true)=>roundaboutCue(frames[i],action=>action==='lookLeft'?'L':'X','en',coach)
  expect(prompt(passing-1)).toContain('Look left (L)')
  expect(prompt(passing)).toContain('is passing your entrance')
  expect(prompt(passed-1)).toContain('Give it room')
  expect(prompt(passed)).toContain('has passed your entrance. Check for other traffic')
  expect(prompt(passed,false)).toContain('Give way to traffic already on the roundabout')
  expect(prompt(passed,false)).not.toContain('has passed your entrance')
  expect(prompt(tick('entry')!)).not.toContain('your entrance')
  const guide=roundaboutGuide(frames,'en')!
  for (const i of [passing,passed]) expect(prompt(i)).toContain(guide.describe(frames[i]).message)
  expect(roundaboutReplay(frames.slice(0,passed))!.timeline.some(m=>m.key==='passed')).toBe(false)
})

it.each([['first',1,'Lehmustie'],['standard',2,'Puistotie'],['third',3,'Lehmustie']] as const)(
  'follows the recorded turn and signals for the %s exit', (variant,n,street)=>{
    const {frames,end,replay,tick}=drive(variant,230)
    expect(end).toMatchObject({outcome:'finished',events:[]})
    expect(tick('lookLeft')).toBe(1)
    expect(tick('brake')).toBeLessThan(tick('entry')!)
    expect(tick('indicate')).toBeLessThan(tick('leave')!)
    expect(replay.exitSignal).toBeUndefined()
    if(tick('indicatorOff')!==undefined) expect(tick('indicatorOff')).toBeGreaterThan(tick('leave')!)
    const reading=roundaboutGuide(frames,'en')!.describe(frames[tick('leave')!]).reading
    expect(reading).toMatch(/Right indicator on · [\d.]+ s before exiting/)
    expect(tick('first')!==undefined).toBe(n>1)
    expect(tick('second')!==undefined).toBe(n>2)
    if(n>1) expect(tick('indicate')).toBeGreaterThan(tick(n===2 ? 'first':'second')!)
    const entry=tick('entry')!
    expect(replay.own[entry]).toEqual({x:frames[entry].x,z:frames[entry].z})
    expect(replay.traffic[entry]).toEqual(circulatingPose(frames[entry].trafficDistance,end.scenarioId))
    const {future}=recordedTrace(replay.own,entry)
    expect(future.length).toBeGreaterThan(5)
    expect(future.some(p=>Math.abs(p.x-frames[entry].x)>3)).toBe(true)
    expect(recordedTrace(replay.own,end.tick).future).toEqual([])
    for(const language of ['fi','sv','en'] as const) {
      const guide=roundaboutGuide(frames,language)!
      expect(guide.describe(frames[0]).label).toContain(street)
      expect(guide.describe(frames[0]).label).toContain(String(n))
      expect(guide.describe(end).message).toContain(street)
      expect(guide.timeline.every(m=>m.label.length)).toBe(true)
    }
  })

it.each([['standard',0],['standard',24],['third',230],['twoLane',0],['twoLane',400]] as const)(
  'matches the physical body clearance on %s after %i ticks of delay', (variant,delay)=>{
    const {frames}=drive(variant,delay)
    const {car}=collisionEngine()
    let measured=0
    for(const frame of frames) {
      const other=circulatingPose(frame.trafficDistance,frame.scenarioId)
      const contact=car.contactShape({x:frame.x,y:frame.z},frame.heading,car,{x:other.x,y:other.z},other.heading,10)
      const gap=roundaboutGap(frame)
      if(!contact) {
        expect(gap?.distance ?? Infinity).toBeGreaterThan(9.9999)
        continue
      }
      measured++
      // The replay displays centimetres. Rapier uses single precision and
      // iterates to a contact tolerance on nearly parallel body edges.
      expect(Math.abs(gap!.distance-Math.max(0,contact.distance))).toBeLessThan(.005)
      if(gap!.distance>0) {
        const [x,z,u,v]=gap!.path.slice(1).split(/ L| /).map(Number)
        expect(Math.hypot(x-u,z-v)).toBeCloseTo(gap!.distance,7)
      } else expect(gap!.path).toBe('')
    }
    if(variant==='third') expect(measured).toBe(0) // The learner waited for the other car to leave.
    else expect(measured).toBeGreaterThan(0)
  })

it('keeps the forced brake before entry and stops both traces at contact',()=>{
  const {record,frames,replay,tick,end}=drive('standard',0)
  expect(tick('yield')).toBe(125)
  expect(tick('entry')).toBe(168)
  expect(tick('contact')).toBe(193)
  expect(recordedTrace(replay.traffic,end.tick).future).toEqual([])
  expect(recordedTrace(replay.own,end.tick).past.length).toBeGreaterThan(5)
  const {describe}=roundaboutGuide(frames,'en')!
  expect(toYieldMarkings(frames[0])).toBeCloseTo(15.3)
  expect(describe(frames[124]).reading).not.toContain('Braking')
  expect(describe(frames[125]).reading).toContain('Circulating car · 21.4 km/h · Braking · Gap')
  expect(describe(frames[125]).message).toContain('maintain its speed')
  expect(describe(frames[126]).message).toContain('braked before your car reached the give-way line')
  expect(describe(frames[168]).reading).not.toContain('give-way line')
  expect(describe(end).reading).toContain('Gap 0 cm')
  expect(roundaboutGap(end)?.path).toBe('')
  expect(roundaboutReplay(reconstruct({...record,version:2}))!.timeline).toEqual(replay.timeline.filter(m=>m.key!=='speed'))
})

it('seeks to the closest approach before the simulation confirms the pass',()=>{
  const {record,frames,tick}=drive('standard',24)
  expect(tick('nearMiss')).toBe(309)
  expect(roundaboutGuide(frames,'en')!.describe(frames[309]).message).toContain('23 cm')
  expect(roundaboutGuide(frames,'fi')!.describe(frames[309]).reading).toContain('Väli 23 cm')
  expect(roundaboutReplay(reconstruct({...record,version:2}))!.timeline.some(m=>m.key==='nearMiss')).toBe(false)
})

it('distinguishes a missing signal from one pointing to the wrong exit',()=>{
  const early=drive('third',230,'early')
  const missing=drive('standard',230,'skip')
  expect(early.tick('early')).toBe(early.tick('first'))
  expect(roundaboutGuide(early.frames,'en')!.describe(early.frames[early.tick('early')!]).message).toContain('second exit')
  expect(missing.tick('indicate')).toBeUndefined()
  expect(missing.tick('signal')).toBe(missing.tick('leave'))
  expect(roundaboutGuide(missing.frames,'en')!.describe(missing.end).message).toContain('Signal right')
  expect(missing.replay.exitSignal).toBe('absent')
  expect(roundaboutGuide(early.frames,'en')!.describe(early.end).message).toContain('passed the first exit')
  const {record,tick}=drive('third',230,'skip')
  record.inputs[tick('first')!].signal='right'
  const frames=reconstruct(record) as RoundaboutState[]
  const detail=roundaboutGuide(frames,'en')!.describe(frames[tick('second')!])
  expect(detail.message).toContain('passed the second exit')
  expect(detail.reading).toContain('Exit 3 · Lehmustie')
})

it.each([
  ['wrong',-18,'left','oppositeIndicator','left indicator was on'],
  ['late',0,'right','indicate','came on just as'],
  ['before',-12,'off','indicatorOff','went off before'],
  ['atExit',0,'off','indicatorOff','went off just as'],
  ['during',6,'off','indicatorOff','went off while'],
] as const)('explains the recorded exit signal (%s) at its own tick',(reason,offset,signal,key,phrase)=>{
  const {record,tick}=drive('standard',230,signal==='off' ? 'normal' : 'skip')
  const leave=tick('leave')!,change=leave+offset
  record.inputs[change-1].signal=signal
  const frames=reconstruct(unpackReplay(packReplay(record))) as RoundaboutState[]
  const replay=roundaboutReplay(frames)!
  expect(replay.exitSignal).toBe(reason)
  expect(replay.timeline).toContainEqual({key,tick:change})
  const fault=Math.max(change,leave)
  expect(replay.timeline).toContainEqual({key:'signal',tick:fault})
  const guide=roundaboutGuide(frames,'en')!
  expect(guide.describe(frames[fault]).message).toContain(phrase)
  expect(guide.describe(frames[fault-1]).message).not.toContain(phrase)
  const label=guide.timeline.find(m=>m.tick===change && m.key===key)!.label
  expect(label).toContain(offset===0?'At exit start':offset>0?'0.1 s after exit began':Math.abs(offset)/60+' s before exiting')
  expect(guide.describe(frames[fault]).reading).toContain(label)
  expect(guide.describe(frames[change-1]).reading).not.toContain(label)
})

it('keeps cancelled and corrected indications in order without inventing a fault or a future exit',()=>{
  const {record,tick}=drive('standard',230)
  const on=tick('indicate')!
  record.inputs[on+9].signal='off'
  record.inputs[on+29].signal='right'
  const frames=reconstruct(record) as RoundaboutState[]
  const replay=roundaboutReplay(frames)!
  expect(replay.exitSignal).toBeUndefined()
  expect(frames.at(-1)!.events).toEqual([])
  expect(replay.timeline.filter(m=>m.key==='indicate').map(m=>m.tick)).toEqual([on,on+30])
  const guide=roundaboutGuide(frames,'en')!
  const indicated=guide.timeline.filter(m=>m.key==='indicate')
  expect(guide.describe(frames[tick('leave')!]).reading).toContain(indicated[1].label)
  const partial=roundaboutGuide(frames.slice(0,on+11),'en')!
  expect(partial.timeline.find(m=>m.key==='indicatorOff')?.label).toBe('Indicator off')
  expect(partial.timeline.some(m=>m.key==='signal')).toBe(false)
})

it.each([400,2300])('keeps the lane change separate from the exit after waiting %i ticks',delay=>{
  const {frames,end,tick}=drive('twoLane',delay)
  expect(end).toMatchObject({outcome:'finished',events:[]})
  const order=['mirror','shoulder','laneSignal','change','outer','indicate','leave'] as const
  const times=order.map(key=>tick(key)!)
  for(let i=1;i<times.length;i++) expect(times[i]).toBeGreaterThan(times[i-1])
  expect(tick('mirror')).toBe(delay+9)
  expect(tick('shoulder')).toBe(delay+21)
  const panel=roundaboutGuide(frames,'en')!
  expect(panel.observations.map(m=>m.tick)).toEqual([end.dual!.changeAt,end.dual!.outerAt])
  expect(panel.describe(frames[tick('outer')!]).message).toContain('Signal right again')
  const focus=aboveFocus.roundabout
  if(typeof focus!=='function') throw Error('Expected the camera to follow the north exit')
  expect(Math.abs(focus(end).z-end.z)).toBeLessThan(30)
})

it('retains the checks for each attempt when a driver returns to the inner lane',()=>{
  const record=newRecording(85,roundabout.scenarios.twoLane.id)
  let state=startRecording(record) as RoundaboutState
  for(let t=0;t<1000;t++) {
    const target=t>=500 && t<700 ?
      {...state,dual:{...state.dual!,changing:false,outerAt:null},signal:'off'} : state
    const input:Input={...neutral,gas:state.speed<4.2,steer:roundaboutSteering(target)}
    if(t===408 || t===708) input.check='mirror-right'
    if(t===420 || t===720) input.check='shoulder-right'
    if(t===426 || t===726) input.signal='right'
    if(t===500) input.signal='off'
    record.inputs.push(input)
    state=stepRoundabout(state,input,record.version)
  }
  const frames=reconstruct(unpackReplay(packReplay(record))) as RoundaboutState[]
  const panel=roundaboutGuide(frames,'en')!
  expect(panel.timeline.map(m=>m.key)).toEqual([
    'mirror','shoulder','laneSignal','change','returned','mirror','shoulder','laneSignal','change','outer',
  ])
  expect(panel.observations.map(m=>m.tick)).toEqual([495,795,974])
  expect(panel.describe(frames[576]).message).toContain('another attempt')
})

it('keeps concurrent lane change faults at the same tick without inventing mirror checks',()=>{
  const {frames,tick}=drive('twoLane',0,'skip')
  expect(tick('mirror')).toBeUndefined()
  expect(tick('shoulder')).toBeUndefined()
  expect(tick('outerGap')).toBe(tick('change'))
  expect(tick('outerCheck')).toBe(tick('change'))
  const {message:feedback,reading}=roundaboutGuide(frames,'en')!.describe(frames[tick('change')!])
  expect(feedback).toContain('closing from behind')
  expect(reading).toMatch(/Outer-lane car .*Braking/)
  expect(reading).not.toContain('give-way line')
  expect(feedback).toContain('blind spot')
  expect(feedback).toContain('Adjust your speed')
})

it('does not extrapolate an exit from an incomplete drive or project another world',()=>{
  const {frames}=drive('twoLane',400)
  const partial=roundaboutReplay(frames.slice(0,200))!
  expect(partial.timeline.some(m=>m.key==='leave')).toBe(false)
  expect(recordedTrace(partial.own,199).future).toEqual([])
  expect(roundaboutReplay(reconstruct(newRecording()))).toBeUndefined()
  expect(roundaboutGuide([],'fi')).toBeUndefined()
})
