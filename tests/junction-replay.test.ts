import {beforeAll,expect,it} from 'vitest'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {lineZ,neutral,step,start,type State} from '../src/sim/intersection'
import {junctionWinter,leftSightLine} from '../src/content/winter-junction'
import {exampleConflict,newRecording,reconstruct} from '../src/sim/replay'
import {approachingCar,junctionMistakeTick,junctionPhase,junctionReplay} from '../src/view/junction-replay'
import {junctionMeasurements} from '../src/view/junction-measurements'
import {junctionGuide} from '../src/view/junction-guide'
import {junctionCue} from '../src/view/exercises'
import {recordedTrace} from '../src/view/recorded-trace'

beforeAll(prepareCollisions)

function drive(wait:number, id='koivula-right', density?:'busy') {
  const record=newRecording(85,id,density)
  record.inputs=Array.from({length:960},(_,i)=>({
    ...neutral,brake:i<wait,gas:i>=wait,look:i<10 ? -1 : i>wait+250 ? 1 : 0,
  }))
  return reconstruct(unpackReplay(packReplay(record))) as State[]
}

it('prompts only for unobserved side streets with the current bindings',()=>{
  const initial=start(85,'empty')
  const cue=(s:State)=>junctionCue(s,action=>action==='lookLeft'?'L':'R','en')
  expect(cue(initial)).toContain('(L and R)')
  const right=step(initial,{...neutral,look:1})
  expect(cue(right)).toBe('Check the side street on your left (L).')
  const left=step(initial,{...neutral,look:-1})
  expect(cue(left)).toBe('Check the side street on your right (R).')
  expect(cue(step(left,{...neutral,look:1}))).toContain('Both sides checked')
})

it('matches the right car passing in replay and ends prompts at entry',()=>{
  const frames=drive(400)
  const {passed,entry}=junctionReplay(frames)!.moments
  const cue=(tick:number,coach=true)=>junctionCue({...frames[tick],sawLeft:true,sawRight:true},undefined,'en',coach)
  expect(junctionCue(frames[passed!],undefined,'en')).toContain('side street on your right')
  expect(cue(passed!-1)).toContain('car from the right')
  expect(cue(passed!)).toContain('Check both ways again')
  expect(cue(passed!,false)).not.toContain('last car')
  expect(cue(entry!)).toBe('Continue straight along Koivukatu.')
})

it('keeps following traffic in view after the leading cars pass',()=>{
  const frames=drive(700,'koivula-yield')
  const cue=(s:State)=>junctionCue({...s,sawLeft:true,sawRight:true},undefined,'en')
  const initial=frames[0]
  const gap=frames.find(s=>approachingCar(s,'left')===s.traffic[2] && approachingCar(s,'right')===s.traffic[3])!
  expect(cue(initial)).toContain('from the left and right')
  expect(cue(gap)).toContain('from the left and right')
  const last=frames.findIndex(s=>!approachingCar(s,'left')&&!approachingCar(s,'right'))
  expect(cue(frames[last-1])).toContain('car from the right')
  expect(cue(frames[last])).toContain('last car')
  expect(cue({...initial,traffic:[initial.traffic[0]]})).toContain('car from the left')
  expect(cue({...start(85,'yield','busy'),traffic:[]})).not.toContain('last car')
})

it.each(['right','yield','stop'] as const)('coaches both checks in continuous %s traffic without announcing a last car',junction=>{
  let state=start(85,junction,'quiet')
  const cue=(coach=true)=>junctionCue(state,action=>action==='lookLeft'?'L':'R','en',coach)
  const waiting={...neutral,brake:true}
  if(junction==='stop') {
    state=step(state,{...neutral,look:-1})
    expect(cue()).toContain('fence')
    while(!state.stoppedAtLine && state.outcome==='driving' && state.tick<500) {
      state=step(state,{...neutral,brake:state.z-2.2-lineZ<=1.4+state.speed**2/14.4})
    }
    expect(cue()).toContain('Stop recorded')
  }
  expect(cue()).toContain('(L and R)')
  state=step(state,{...waiting,look:1})
  expect(cue()).toContain('on your left (L)')
  state=step(state,{...waiting,look:-1})
  expect(cue()).toContain('Choose a gap')
  expect(cue(false)).not.toContain('Choose a gap')
  while(state.outcome==='driving' && state.tick<700 && (approachingCar(state,'left') || approachingCar(state,'right'))) state=step(state,waiting)
  expect(cue()).toContain('More cars may arrive')
  expect(cue()).not.toContain('last car')
  expect(cue(false)).not.toContain('More cars')
  while(state.outcome==='driving' && state.tick<1200 && !approachingCar(state,'right')) state=step(state,waiting)
  expect(approachingCar(state,'right')).toBeDefined()
  expect(cue()).toContain('Choose a gap')
  expect(cue()).not.toContain('More cars')
})

it.each([['fi','Kytke pyyhkimet päälle','Tarkista sivukadut','Seuraa liikennettä'],
  ['sv','Slå på vindrutetorkarna','Kontrollera sidogatorna','Håll uppsikt'],
  ['en','Switch on the wipers','Check both side streets','Watch traffic']] as const)(
  'uses the current wiper and look bindings before calling out busy cross traffic in %s',(lang,wipers,scan,watch)=>{
    let state=start(85,'rainYield','busy')
    const cue=(coach=true)=>junctionCue(state,action=>action==='wipers'?'W':action==='lookLeft'?'L':'R',lang,coach)
    expect(cue()).toContain(wipers+' (W)')
    expect(cue(false)).not.toContain(wipers)
    state=step(state,{...neutral,wipers:true})
    expect(cue()).toContain(scan+' (L')
    state=step(state,{...neutral,look:-1})
    expect(cue()).toContain('(R)')
    state=step(state,{...neutral,look:1})
    expect(cue()).toContain(watch)
    expect(cue(false)).not.toContain(watch)
    state=step(state,{...neutral,wipers:false})
    expect(cue()).toContain(wipers)
    expect(cue()).not.toContain(watch)
  })

it('locates both checks, entry, forced braking and contact in the example',()=>{
  const record=exampleConflict()
  const guide=junctionReplay(reconstruct(unpackReplay(packReplay(record))))!
  expect(guide.moments).toEqual({left:1,right:31,entry:192})
  expect(guide.incidents).toEqual([{key:'braking',tick:217,side:'right'},{key:'collision',tick:239,side:'right'}])
  expect([0,192,216,217,238,239].map(t=>junctionPhase(guide,t))).toEqual([
    'approach','entry','entry','braking','braking','collision',
  ])
  expect(junctionReplay(reconstruct({...record,version:3}))).toEqual(guide)
})

it('shows forced braking before impact even when a missed check was graded first',()=>{
  const end=drive(0).at(-1)!
  expect(end.events.map(event=>event.rule)).toEqual(['speed','scan','yield','collision'])
  const [speed,check,braking,impact]=end.events
  expect(end.eventTick).toBe(speed.tick)
  expect(speed.tick).toBeLessThan(check.tick)
  expect(check.tick).toBeLessThan(braking.tick)
  expect(braking.tick).toBeLessThan(impact.tick)
  expect(junctionMistakeTick(end)).toBe(braking.tick)
  expect(junctionMistakeTick({...end,events:[check,impact]})).toBe(impact.tick)
})

it('preserves checks and stop-line jumps alongside earlier speeding',()=>{
  const record=newRecording(85,'koivula-right')
  record.inputs=Array.from({length:960},(_,i)=>({...neutral,brake:i<400,gas:i>=400}))
  const scan=reconstruct(record).at(-1)! as State
  expect(scan.events.map(event=>event.rule)).toEqual(['speed','scan'])
  expect(junctionMistakeTick(scan)).toBe(scan.events[1].tick)
  const checked=drive(400).at(-1)!
  expect(checked.events.map(e=>e.rule)).toEqual(['speed'])
  expect(junctionMistakeTick(checked)).toBe(checked.eventTick)
  const stop=drive(0,'koivula-stop').at(-1)!
  expect(stop.events[1].rule).toBe('stop')
  expect(junctionMistakeTick(stop)).toBe(stop.events[1].tick)
})

it('compares the passing car with entry without inventing a yield error',()=>{
  const frames=drive(400)
  const guide=junctionReplay(frames)!
  const {passed,entry}=guide.moments
  expect(passed).toBeLessThan(entry!)
  expect(approachingCar(frames[passed!-1])).toBeDefined()
  expect(approachingCar(frames[passed!])).toBeUndefined()
  expect(guide.incidents).toEqual([])
  expect(junctionPhase(guide,passed!)).toBe('passed')
  expect(junctionPhase(guide,entry!)).toBe('entry')
  expect(junctionPhase(guide,guide.endTick)).toBe('clear')
})

it('keeps a recorded near miss distinct from contact and a clean crossing',()=>{
  const frames=drive(21)
  const guide=junctionReplay(frames)!
  expect(junctionMistakeTick(frames.at(-1)!)).toBe(285)
  expect(guide.incidents).toEqual([{key:'nearMiss',tick:285,side:'right'}])
  expect(junctionPhase(guide,284)).toBe('entry')
  expect(junctionPhase(guide,285)).toBe('nearMiss')
  expect(junctionPhase(guide,guide.endTick)).toBe('nearMiss')
})

it('shows the left car at minimum clearance even as it departs, then the right car at impact',()=>{
  const frames=drive(204,'koivula-yield')
  const data=junctionMeasurements(frames,[],'en')!
  const pass=frames.at(-1)!.events.find(e=>e.rule==='nearMiss')!
  expect(data.moments.find(m=>m.key.startsWith('closest-'))).toMatchObject({tick:514,label:expect.stringContaining('from the left')})
  const crossing=data.traffic(frames[514],'left')!
  expect(crossing.gap.distance).toBeCloseTo(pass.closePass!.gap,10)
  expect(data.reading(frames[514])).toContain('Gap '+Math.round(crossing.gap.distance*100)+' cm')
  expect(data.traffic(frames[540],'right')!.gap.distance).toBe(0)
  expect(junctionMeasurements(frames.slice(0,515),[],'sv')!.moments).toEqual([])
})

it('limits the path to one car through busy-traffic replacement and a truncated replay',()=>{
  const frames=drive(400,'koivula-right','busy')
  const tick=junctionReplay(frames)!.moments.passed!
  const data=junctionMeasurements(frames.slice(0,tick+1),[],'fi')!
  const lead=data.traffic(frames[tick-1],'right')!
  const next=data.traffic(frames[tick],'right')!
  expect(lead.track).not.toBe(next.track)
  expect(next.track.points.at(-1)!.x).toBe(next.car.x)
  expect(recordedTrace(next.track.points,tick-next.track.start).future).toEqual([])
})

it('starts a new trace when another car takes a vacated render slot',()=>{
  const record=newRecording(85,'koivula-right','busy')
  record.inputs=Array(3800).fill({...neutral,brake:true})
  const frames=reconstruct(record) as State[]
  const stream=junctionMeasurements(frames,record.inputs,'fi')!
  const replacement=frames.map(s=>stream.traffic(s,'right')).find(t=>t &&
    frames[0].traffic.some(car=>car.slot===t.car.slot && car.id!==t.car.id))!
  expect(replacement.track.start).toBeGreaterThan(0)
  expect(replacement.track.start).toBe(frames.findIndex(f=>f.traffic.some(c=>c.id===replacement.car.id)))
  expect(recordedTrace(replacement.track.points,0).past).toEqual([])
})

it('follows the next car after the lead car passes in busy traffic',()=>{
  const frames=drive(400,'koivula-right','busy')
  const tick=junctionReplay(frames)!.moments.passed!
  const first=approachingCar(frames[tick-1])!
  const next=approachingCar(frames[tick])!
  expect(next.id).not.toBe(first.id)
  expect(next.x).toBeGreaterThan(first.x)
})

it('distinguishes a late look from a side check and leaves the empty crossing empty',()=>{
  const frames=drive(0,'koivula-empty')
  const guide=junctionReplay(frames)!
  expect(frames[252].gaze).toBe('right')
  expect(guide.moments).toEqual({left:1,entry:192})
  expect(guide.junction).toBe('empty')
  expect(approachingCar(frames[192])).toBeUndefined()
  expect(junctionPhase(guide,guide.endTick)).toBe('empty')
  const replay=junctionGuide(frames,'en',[])!
  expect(replay.timeline.filter(t=>t.key.startsWith('late-'))).toEqual([
    {key:'late-right',tick:252,label:'Late look · Right'},
  ])
  expect(replay.describe(frames[1]).message).toContain('Check the right')
  expect(replay.describe(frames[191]).reading).not.toContain('before entry')
  expect(replay.describe(frames[192]).reading).toContain('Left · 3.18 s before entry\nRight · No check')
  expect(replay.describe(frames[251]).reading).toContain('Right · No check')
  expect(replay.describe(frames[252]).reading).toContain('Right · 1 s after entry')
  expect(replay.describe(frames[252]).message).toContain('Late look · Right')
  expect(replay.describe(frames.at(-1)!).message).toContain('without checking the right')
})

it('marks the last fresh look on each approach and shows only wiper settings observed by that tick',()=>{
  const record=newRecording(85,'koivula-rain-yield')
  record.inputs=Array.from({length:250},(_,i)=>({
    ...neutral,gas:true,look:i===0 || i===30 || (i>=90 && i<120) ? -1 : i===10 || i===150 ? 1 : 0,
    wipers:(i>=20 && i<60) || i>=140,
  }))
  const frames=reconstruct(record) as State[]
  const guide=junctionGuide(frames,'en',record.inputs)!
  expect(guide.timeline.filter(m=>m.key.startsWith('last-'))).toEqual([
    {key:'last-left',tick:91,label:'Last look · Left'},
    {key:'last-right',tick:151,label:'Last look · Right'},
  ])
  expect(guide.describe(frames[30]).reading).toContain('Left · Wipers off')
  expect(guide.describe(frames[31]).reading).toContain('Left · Wipers on')
  expect(guide.describe(frames[91]).reading).toContain('Left · Wipers off')
  expect(guide.describe(frames[151]).reading).toContain('Right · Wipers on')
  expect(guide.describe(frames[192]).reading).toContain('Left · Last look · 1.68 s before entry · Wipers off\nRight · Last look · 0.68 s before entry · Wipers on')
})

it('keeps the wiper setting from each look, even if a driver changes it during a conflict',()=>{
  const record=newRecording(85,'koivula-rain-yield')
  record.inputs=Array.from({length:400},(_,i)=>({
    ...neutral,gas:true,look:i===0 || i===211 ? -1 : i===198 || i===210 ? 1 : 0,
    wipers:i>=12 && i<200,
  }))
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  const guide=junctionGuide(frames,'en',record.inputs)!
  expect(guide.timeline.filter(m=>m.key.startsWith('late-'))).toEqual([
    {key:'late-right',tick:199,label:'Late look · Right'},
  ])
  expect(guide.describe(frames[1]).reading).toContain('Left · Wipers off')
  expect(guide.describe(frames[191]).reading).toContain('Left · Wipers off')
  expect(guide.describe(frames[0]).reading).not.toContain('Wipers off')
  expect(guide.describe(frames[191]).reading).not.toContain('after entry')
  expect(guide.describe(frames[192]).reading).toContain('Left · 3.18 s before entry · Wipers off\nRight · No check')
  expect(guide.describe(frames[198]).reading).not.toContain('Wipers on')
  expect(guide.describe(frames[199]).message).toContain('Late look · Right')
  expect(guide.describe(frames[199]).message).toContain('from the left')
  expect(guide.describe(frames.at(-1)!).reading).toContain('Right · 0.12 s after entry · Wipers on')
  expect(frames.at(-1)!.sawRight).toBe(false)
  expect(frames.at(-1)!.rain?.wipers).toBe(false)
})

it.each(['koivula-yield','koivula-right','koivula-stop','koivula-snowbank-yield'])(
  'uses the simulator verdict for a %s side look on the entry tick',id=>{
    const record=newRecording(85,id)
    const entry=junctionReplay(drive(0,id))!.moments.entry!
    record.inputs=Array.from({length:400},(_,i)=>({
      ...neutral,gas:true,look:i===0 ? -1 : i>=entry-1 ? 1 : 0,
    }))
    const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
    const guide=junctionGuide(frames,'en',record.inputs)!
    const late=guide.timeline.filter(m=>m.key==='late-right')
    const obstructed=id==='koivula-stop' || id==='koivula-snowbank-yield'
    expect(frames[entry].sawRight).toBe(!obstructed)
    expect(late.map(m=>m.tick)).toEqual(obstructed ? [entry] : [])
    const reading=guide.describe(frames[entry]).reading
    expect(reading).toContain(obstructed ? 'Right · Late look · at entry' : 'Right · at entry')
    if(obstructed) expect(reading).toContain('Left · View blocked')
    expect(reading).not.toContain('Wipers')
  })

it('honours the last accepted step and ignores repeat glances after a successful scan',()=>{
  const record=newRecording(85,'koivula-empty')
  record.inputs=Array.from({length:960},(_,i)=>({...neutral,gas:true,look:i===0 || i>191 ? 1 : i===191 ? -1 : 0}))
  const frames=reconstruct(record) as State[]
  const guide=junctionGuide(frames,'en',record.inputs)!
  expect(guide.describe(frames[191]).message).toContain('Check the left')
  expect(guide.describe(frames[192]).reading).toContain('Left · at entry')
  expect(guide.describe(frames.at(-1)!).message).toContain('The limit was 30 km/h')
  expect(guide.timeline.some(t=>t.key.startsWith('late-'))).toBe(false)
  expect(frames.at(-1)!.events.map(e=>e.rule)).toEqual(['speed'])
})

it('keeps mirror and shoulder views distinct from side street observations',()=>{
  const record=newRecording(85,'koivula-empty')
  record.inputs=Array.from({length:960},(_,i)=>({...neutral,gas:true,check:i%2 ? 'mirror-left' : 'shoulder-right'}))
  const frames=reconstruct(record) as State[]
  const guide=junctionGuide(frames,'sv',record.inputs)!
  expect(guide.timeline.map(t=>t.key)).toEqual(['speed','entry'])
  expect(guide.describe(frames.at(-1)!).message).toContain('någondera sidogatan')
  expect(guide.describe(frames.at(-1)!).reading).toContain('Vänster · Ingen blick\nHöger · Ingen blick')
})

it('gives no entry verdict if the drive times out before reaching the junction',()=>{
  let state=start(85,'empty')
  const frames=[state]
  while(state.outcome==='driving') {
    state=step(state,{...neutral,brake:true,look:1})
    frames.push(state)
  }
  const guide=junctionGuide(frames,'fi',[])!
  expect(state.outcome).toBe('timeout')
  expect(guide.timeline.some(t=>t.key==='entry')).toBe(false)
  expect(guide.describe(state).message).toContain('Tarkista vielä vasen')
  expect(guide.describe(state).reading).not.toContain('Ei katsetta')
})

it('does not apply the guide to traffic lights or an empty buffer',()=>{
  expect(junctionReplay(drive(0,'koivula-signals-red'))).toBeUndefined()
  expect(junctionReplay([])).toBeUndefined()
})

it.each([undefined,'busy'] as const)('shows both approaches and a right-side near miss under B5 (%s)',density=>{
  const frames=drive(23,'koivula-yield',density)
  const guide=junctionReplay(frames)!
  expect(guide.signed).toBe(true)
  expect(approachingCar(frames[0],'left')!.direction).toBe(1)
  expect(approachingCar(frames[0],'right')!.direction).toBe(-1)
  expect(guide.incidents).toEqual([{key:'nearMiss',tick:292,side:'right',number:density ? 4 : undefined}])
  expect(junctionPhase(guide,0)).toBe('yieldApproach')
  expect(junctionPhase(guide,292)).toBe('nearMiss')
})

it('follows the next left-hand car and distinguishes wet and dry traffic timings',()=>{
  const frames=drive(150,'koivula-yield')
  expect(approachingCar(frames[0],'left')!.x).toBeGreaterThan(-30)
  expect(approachingCar(frames[240],'left')!.x).toBeLessThan(-30)
  expect(junctionReplay(frames)!.incidents).toEqual([
    {key:'braking',tick:460,side:'left'},{key:'collision',tick:468,side:'left'},
  ])
  expect(junctionReplay(drive(0,'koivula-rain-yield'))!.incidents).toEqual([
    {key:'braking',tick:199,side:'left'},{key:'collision',tick:227,side:'left'},
  ])
  const safe=junctionReplay(drive(500,'koivula-yield'))!
  expect(junctionPhase(safe,safe.endTick)).toBe('signedClear')
})

function busyReplay(wait:number) {
  const record=newRecording(85,'koivula-yield','busy')
  record.inputs=Array.from({length:wait+420},(_,tick)=>({...neutral,brake:tick<wait,gas:tick>=wait}))
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  return {frames,inputs:record.inputs,end:frames.at(-1)!}
}

it('matches a generated car after earlier traffic has left and respects the retry boundary',()=>{
  const {frames,inputs,end}=busyReplay(1550)
  expect(end.events.map(e=>[e.tick,e.rule])).toEqual([[1804,'speed'],[1852,'scan'],[1880,'yield'],[1882,'collision']])
  expect(junctionMistakeTick(end)).toBe(1880)
  expect(junctionMistakeTick(end,1852)).toBe(1880)
  expect(junctionMistakeTick(end,1880)).toBe(1882)
  expect(junctionMistakeTick(end,1882)).toBeNull()
  expect(end.eventTick).toBe(1804)
  for(const [language,label,vehicle] of [['fi','Auto 13 oikealta','auto 13'],['sv','Bil 13 från höger','bil 13'],['en','Car 13 from the right','car 13']] as const) {
    const guide=junctionGuide(frames,language,inputs)!
    const at=guide.describe(frames[1880])
    expect(guide.timeline.find(e=>e.key==='braking')!.label).toContain(vehicle)
    expect(at.message.toLowerCase()).toContain(vehicle)
    expect(at.reading.split('\n').find(row=>row.startsWith(label))).toContain('21 cm')
    expect(guide.describe(end).reading.split('\n').find(row=>row.startsWith(label))).toContain('0 cm')
  }
})

it('shows both incident vehicles when one hits the learner as the other brakes',()=>{
  const {frames,inputs,end}=busyReplay(3525)
  const data=junctionMeasurements(frames,inputs,'en')!
  const left=data.traffic(end,'left')!,right=data.traffic(end,'right')!
  expect(end.events.slice(-2).map(e=>[e.tick,e.rule,e.actor])).toEqual([[3855,'collision',26],[3855,'yield',27]])
  expect(right.car.slot).toBe(frames[0].traffic[0].slot)
  expect(right.car.id).not.toBe(frames[0].traffic[0].id)
  expect(left.incident && right.incident).toBe(true)
  expect(left.gap.distance).toBe(0)
  expect(right.gap.distance).toBeCloseTo(3.76,1)
  const guide=junctionGuide(frames,'en',inputs)!
  expect(junctionPhase(junctionReplay(frames)!,end.tick)).toBe('signedCollision')
  expect(guide.describe(end).message).toMatch(/collided with car 27 from the left.*Car 28 from the right had to brake/)
  expect(guide.describe(end).reading).toMatch(/Car 27 from the left.*0 cm.*\nCar 28 from the right.*3.8 m/)
  expect(junctionMistakeTick(end)).toBe(3835)
})

it('keeps the departing car at the minimum gap and its confirmation, then resumes tracking the next car',()=>{
  const {frames,inputs,end}=busyReplay(3600)
  const data=junctionMeasurements(frames,inputs,'en')!
  const event=end.events.find(e=>e.rule==='nearMiss')!
  const closest=data.moments.find(m=>m.key==='closest-27')!
  expect(closest.tick).toBe(event.tick-1)
  expect(closest.label).toContain('car 28')
  expect(data.traffic(frames[closest.tick],'right')!.gap.distance).toBeCloseTo(event.closePass!.gap,10)
  expect(data.traffic(frames[event.tick],'right')!.car.id).toBe(27)
  expect(data.traffic(frames[event.tick+1],'right')!.car.id).not.toBe(27)
  expect(junctionMistakeTick(end)).toBe(event.tick)
})

it('keeps default B5 traffic unnumbered and preserves a missed snowbank check on its own',()=>{
  const frames=drive(0,'koivula-rain-yield')
  const guide=junctionGuide(frames,'en',[])!
  expect(guide.timeline.find(m=>m.key==='braking')!.label).not.toMatch(/car \d+/)
  expect(guide.describe(frames[199]).reading).toContain('Car from the left')
  expect(junctionMistakeTick(frames.at(-1)!)).toBe(199)
  const winter=drive(0,'koivula-snowbank-yield','busy')
  const entry=junctionMistakeTick(winter.at(-1)!)!
  expect(winter[entry].events.at(-1)!.rule).toBe('snowbank')
  expect(junctionGuide(winter,'en',[])!.describe(winter[entry]).message).toContain('snowbank')
})

it('switches sides when a near miss on the left precedes a conflict on the right',()=>{
  const guide=junctionReplay(drive(204,'koivula-yield'))!
  expect(guide.incidents).toEqual([
    {key:'nearMiss',tick:515,side:'left'},
    {key:'braking',tick:534,side:'right'},
    {key:'collision',tick:540,side:'right'},
  ])
  expect([515,533,534,540].map(t=>junctionPhase(guide,t))).toEqual([
    'nearMiss','nearMiss','rightBraking','signedCollision',
  ])
})

it('keeps an early stop distinct from a stop at the line, even with no traffic conflict',()=>{
  const frames=drive(500,'koivula-stop')
  expect(frames[300].speed).toBe(0)
  const guide=junctionReplay(frames)!
  expect(guide.moments.stopped).toBeUndefined()
  expect(junctionCue(frames[300],undefined,'en')).toContain('Stop at the line')
  expect(junctionCue(frames[794],undefined,'en')).not.toContain('Stop recorded')
  expect(guide.moments.missedStop).toBe(794)
  const replay=junctionGuide(frames,'en',[{...neutral,brake:true}])!
  expect(replay.timeline.find(m=>m.key==='own-brake')?.tick).toBe(1)
  const early=replay.timeline.find(m=>m.key.startsWith('short-'))!
  expect(frames[early.tick].speed).toBe(0)
  expect(replay.describe(frames[early.tick]).reading).toContain('To stop line')
  expect(replay.describe(frames[794]).reading).toContain('Past stop line')
  expect(junctionPhase(guide,793)).toBe('visible')
  expect(junctionPhase(guide,794)).toBe('missedStop')
  expect(junctionPhase(guide,802)).toBe('entry')
  expect(junctionPhase(guide,guide.endTick)).toBe('missedStop')
})

it('distinguishes a late stop from crossing the STOP line and measures the bumper in a packed replay',()=>{
  const record=newRecording(85,'koivula-stop')
  record.inputs=Array.from({length:820},(_,t)=>({...neutral,brake:t>=384 && t<720,gas:t>=720}))
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  expect(frames[392].events.find(e=>e.rule==='stop')?.tick).toBe(392)
  expect(frames[406].speed).toBeGreaterThan(0)
  expect(frames[407].speed).toBe(0)
  expect(lineZ+2.2-frames[407].z).toBeCloseTo(.2125,4)
  for(const [language,label,past] of [
    ['fi','Pysähdys viivan jälkeen','Viivan yli'],
    ['sv','Stopp efter linjen','Förbi linjen'],
    ['en','Stopped past the line','Past stop line'],
  ] as const) {
    const guide=junctionGuide(frames,language,record.inputs)!
    expect(guide.timeline.filter(m=>m.key==='lateStop')).toEqual([{tick:407,key:'lateStop',label:label+' · 21 cm'}])
    expect(guide.timeline.some(m=>m.key==='stopped')).toBe(false)
    expect(guide.describe(frames[392]).message).not.toContain('21 cm')
    expect(guide.describe(frames[407]).message).toContain('21 cm')
    expect(guide.describe(frames[450]).message).toContain('21 cm')
    expect(guide.describe(frames[740]).message).not.toContain('21 cm')
    expect(guide.describe(frames[407]).reading).toContain(past+' 21 cm')
  }
})

it('only explains the first stop after a recorded miss, never an impact or a second stop after success',()=>{
  const s=start(85,'stop')
  const moving={...s,tick:1,speed:1,z:lineZ+2,events:[{tick:1,rule:'stop' as const}]}
  const rest={...moving,tick:2,speed:0,z:lineZ+1.9}
  const stops=(frames:State[])=>junctionMeasurements(frames,[],'en')!.moments.filter(m=>m.key==='lateStop').map(m=>m.tick)
  expect(stops([moving,rest,{...moving,tick:3,z:lineZ+1.8},{...rest,tick:4,z:lineZ+1.7}])).toEqual([2])
  expect(stops([moving,{...rest,outcome:'collision'}])).toEqual([])
  expect(stops([moving,rest].map(frame=>({...frame,stoppedAtLine:true,events:[]})))).toEqual([])
  expect(stops([moving])).toEqual([])
})

it('marks the first simulation tick at rest at the STOP line',()=>{
  let state=start(85,'stop')
  const record=newRecording(85,'koivula-stop')
  while (state.outcome==='driving') {
    const brake=state.stoppedAtLine ? state.tick<720 : state.z-2.2-lineZ<=1.4+state.speed**2/14.4
    const input={...neutral,brake,gas:state.tick>=720,look:state.tick<20 || state.stoppedAtLine ? -1 : 1} as const
    record.inputs.push(input)
    state=step(state,input)
  }
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  const guide=junctionReplay(frames)!
  const tick=guide.moments.stopped!
  expect(frames[tick-1].speed).toBeGreaterThan(0)
  expect(frames[tick].speed).toBe(0)
  expect(junctionPhase(guide,tick)).toBe('stopped')
  expect(junctionCue(frames[tick-1],undefined,'en')).toContain('Stop at the line')
  expect(junctionCue(frames[tick],undefined,'en')).toContain('Stop recorded')
  expect(guide.moments.missedStop).toBeUndefined()
  const replay=junctionGuide(frames,'sv',record.inputs)!
  expect(replay.timeline.find(m=>m.key==='own-brake')?.tick).toBe(record.inputs.findIndex(i=>i.brake)+1)
  expect(replay.describe(frames[tick]).reading).toContain('Till linjen')
  expect(replay.timeline.some(m=>m.key.startsWith('short-'))).toBe(false)
  expect(junctionPhase(guide,guide.endTick)).toBe('signedClear')
})

it.each([true,false])('clips the early sight line and records a clear second look only if made (%s)',again=>{
  const record=newRecording(85,'koivula-snowbank-yield')
  record.inputs=Array.from({length:1200},(_,i)=>({...neutral,
    brake:i>=350 && i<840,gas:i>=840,look:i<20 || (again && i>=540 && i<560) ? -1 : i>=500 && i<520 ? 1 : 0,
  }))
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  const guide=junctionReplay(frames)!
  const winter=junctionWinter('winterYield')!
  const {blocked,visible,left}=guide.moments
  expect(blocked).toBe(1)
  expect(visible).toBeLessThan(501)
  expect(left).toBe(again ? 541 : undefined)
  const sight=(i:number)=>leftSightLine(frames[i].x,frames[i].z,winter)
  expect(sight(1).blocked).toBe(true)
  expect(sight(1).z).toBeCloseTo(winter.bank.z+winter.bank.length/2)
  expect(sight(visible!-1).blocked).toBe(true)
  expect(sight(visible!).x).toBeCloseTo(winter.leftApproach.x)
  expect(junctionPhase(guide,1)).toBe('blocked')
  expect(junctionPhase(guide,visible!)).toBe('visible')
  expect(junctionPhase(guide,guide.endTick)).toBe(again ? 'signedClear' : 'missedView')
})
