import {beforeAll,expect,it} from 'vitest'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {stepRoundabout,type RoundaboutState} from '../src/sim/roundabout'
import {circulatingPose,roundabout,roundaboutSteering} from '../src/sim/roundabout-road'
import {neutral,type Input} from '../src/sim/vehicle'
import {roundaboutGuide} from '../src/view/roundabout-guide'
import {recordedTrace} from '../src/view/recorded-trace'
import {roundaboutReplay} from '../src/view/roundabout-replay'
import {aboveFocus} from '../src/view/world-views'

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
      input.gas=!input.brake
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

it.each([['first',1,'Lehmustie'],['standard',2,'Puistotie'],['third',3,'Lehmustie']] as const)(
  'follows the recorded turn and signals for the %s exit', (variant,n,street)=>{
    const {frames,end,replay,tick}=drive(variant,230)
    expect(end).toMatchObject({outcome:'finished',events:[]})
    expect(tick('lookLeft')).toBe(1)
    expect(tick('brake')).toBeLessThan(tick('entry')!)
    expect(tick('indicate')).toBeLessThan(tick('leave')!)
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

it('keeps the forced brake before entry and stops both traces at contact',()=>{
  const {record,frames,replay,tick,end}=drive('standard',0)
  expect(tick('yield')).toBe(125)
  expect(tick('entry')).toBe(168)
  expect(tick('contact')).toBe(193)
  expect(recordedTrace(replay.traffic,end.tick).future).toEqual([])
  expect(recordedTrace(replay.own,end.tick).past.length).toBeGreaterThan(5)
  expect(roundaboutGuide(frames,'en')!.describe(frames[125]).message).toContain('maintain its speed')
  expect(roundaboutReplay(reconstruct({...record,version:2}))!.timeline).toEqual(replay.timeline)
})

it('seeks to the closest approach before the simulation confirms the pass',()=>{
  const {record,frames,tick}=drive('standard',24)
  expect(tick('nearMiss')).toBe(309)
  expect(roundaboutGuide(frames,'en')!.describe(frames[309]).message).toContain('23 cm')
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
  const feedback=roundaboutGuide(frames,'en')!.describe(frames[tick('change')!]).message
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
