import {beforeAll,expect,it} from 'vitest'
import {crossingRoad} from '../src/content/road-scenarios'
import {seasonalPatches} from '../src/content/seasonal-crossing'
import {crossingDraft} from '../src/content/authored-scenario'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {crossings,vanSightObstruction,type CrossingState} from '../src/sim/crossing'
import {authoredRecording,newRecording,reconstruct} from '../src/sim/replay'
import {axlePositions,neutral} from '../src/sim/vehicle'
import {crossingGuide} from '../src/view/crossing-guide'
import {crossingCue} from '../src/view/exercises'
import {crossingGap} from '../src/view/crossing-measurements'
import {crossingPhase,crossingReplay,type CrossingMoment} from '../src/view/crossing-replay'

beforeAll(prepareCollisions)

function drive(id='koivula-pedestrian',go=0,brakeStart=0,demist=false) {
  const record=newRecording(85,id)
  record.inputs=Array.from({length:1100},(_,i)=>({...neutral,
    brake:i>=brakeStart && i<go,gas:i>=go,look:i>=32 && i<48 ? 1 : 0,...(demist && {demister:true}),
  }))
  const frames=reconstruct(unpackReplay(packReplay(record))) as CrossingState[]
  const guide=crossingReplay(frames)!
  const tick=(key:CrossingMoment)=>guide.timeline.find(m=>m.key===key)?.tick
  const phase=(index:number)=>crossingPhase(guide,frames[index])
  return {record,frames,guide,tick,phase}
}

it('keeps contact, a close pass, and a clean crossing distinct in archived drives',()=>{
  const hit=drive()
  expect(hit.tick('kerb')).toBe(108)
  expect(hit.tick('entry')).toBe(205)
  expect(hit.phase(210)).toBe('entry')
  expect(hit.tick('contact')).toBe(211)
  expect(hit.phase(211)).toBe('contact')
  expect(crossingGap(hit.frames[211])).toEqual({gap:0,path:''})
  const close=drive('koivula-pedestrian',25)
  expect(close.tick('nearMiss')).toBe(295)
  expect(close.tick('contact')).toBeUndefined()
  expect(close.phase(295)).toBe('nearMiss')
  const replay=crossingGuide(close.frames,'en',close.record.inputs)!
  const closest=replay.timeline.find(m=>m.key==='closest')!
  expect(closest.tick).toBe(294)
  const {gap,path}=crossingGap(close.frames[294])
  expect(gap).toBeCloseTo(close.frames[295].events.find(e=>e.rule==='nearMiss')!.closePass!.gap,10)
  expect(closest.label).toContain(Math.round(gap*100)+' cm')
  const [a,b]=path.split(' L').map(s=>s.replace('M','').split(' ').map(Number))
  expect(Math.hypot(a[0]-b[0],a[1]-b[1])).toBeCloseTo(gap,10)
  expect(crossingGuide(close.frames.slice(0,295),'en')!.timeline.some(m=>m.key==='closest')).toBe(false)
  const old=crossingReplay(reconstruct({...close.record,version:3}))!
  expect(old.timeline.some(m=>m.key==='nearMiss')).toBe(false)
  expect(crossingGuide(reconstruct({...close.record,version:3}),'fi')!.timeline.some(m=>m.key==='closest')).toBe(false)
  const clean=drive('koivula-pedestrian',120)
  expect(clean.phase(clean.tick('entry')!)).toBe('entryClear')
  expect(clean.phase(clean.tick('entry')!+10)).toBe('entryClear')
  expect(clean.phase(1099)).toBe('speed')
  const archived=reconstruct({...clean.record,version:9}) as CrossingState[]
  expect(crossingPhase(crossingReplay(archived)!,archived[1099])).toBe('clear')
  expect(clean.tick('pass')).toBeUndefined()
})

it.each(['koivula-pedestrian','koivula-stopped-at-crossing'])('matches live instructions to the replay kerbs in %s',id=>{
  const van=id==='koivula-stopped-at-crossing'
  const {tick,frames}=drive(id,van?760:560,van?320:0)
  const cue=(i:number,coach=true)=>crossingCue(frames[i],'en',coach)
  const pavement=tick('pavement')!
  if(van) {
    expect(cue(tick('blocked')!)).toContain('Stop alongside the van')
    expect(cue(tick('stopped')!-1)).not.toContain('The pedestrian is crossing')
    expect(cue(tick('stopped')!)).toContain('Stop recorded. The pedestrian is crossing')
    expect(cue(tick('stopped')!,false)).toBe('Stop recorded. Check the crossing before continuing.')
  } else {
    const kerb=tick('kerb')!
    expect(cue(kerb-1)).toContain('is approaching')
    expect(cue(kerb)).toContain('is crossing')
    expect(cue(kerb)).toContain('m from your front bumper')
    expect(cue(kerb,false)).not.toContain('is crossing')
    expect(crossingCue({...frames[kerb],crossing:'fog'},'en')).toBe(cue(kerb,false))
  }
  expect(cue(pavement-1)).toContain('is crossing')
  expect(cue(pavement)).toContain('on the far pavement. Check the crossing')
  expect(cue(pavement,false)).not.toContain('far pavement')
  expect(cue(frames.length-1)).toContain('You have passed the crossing')
})

it('preserves both van observations and the separate look made while the view was blocked',()=>{
  const {guide,tick,frames,phase}=drive('koivula-stopped-at-crossing',520,320)
  expect(tick('blocked')).toBe(25)
  expect(tick('lookRight')).toBe(33)
  expect(phase(33)).toBe('blocked')
  expect(tick('visible')).toBe(190)
  expect(tick('stopped')).toBe(347)
  const replay=crossingGuide(frames,'en')!
  expect(replay.describe(frames[190]).reading).toContain('View cleared · Braking 2.18 s after')
  expect(replay.describe(frames[321]).reading).toContain('View cleared · Braking 2.18 s after')
  expect(replay.describe(frames[347]).reading).toContain('To front of van')
  expect(tick('pass')).toBeUndefined()
  expect(guide.observations.map(m=>m.key)).toEqual(['blocked','visible','stopped','passed','pavement'])
  expect(phase(1099)).toBe('speed')
  const cargo=crossingRoad.screened.van.cargo
  const boundary=(x:number,z:number)=>Math.max(Math.abs(x-cargo.x)*2/cargo.width,Math.abs(z-cargo.z)*2/cargo.length)
  for(const frame of frames.slice(0,200)) {
    const point=vanSightObstruction(frame)
    if(frame.tick<25 || frame.tick>=190) expect(point).toBeUndefined()
    else expect(boundary(point!.x,point!.z)).toBeCloseTo(1)
  }
})

it('distinguishes a blocked rightward look from the first one after the sight line opens',()=>{
  const {record,frames,guide}=drive('koivula-stopped-at-crossing',520,320)
  expect(guide.blockedLook).toBe(33)
  expect(guide.clearLook).toBeUndefined()
  expect(crossingGuide(frames,'en')!.describe(frames[347]).message).toContain('van hid the pedestrian')
  function replay(start:number,end:number) {
    const inputs=record.inputs.map((input,i)=>i>=start && i<end ? {...input,look:1 as const} : input)
    const drive=reconstruct(unpackReplay(packReplay({...record,inputs}))) as CrossingState[]
    const panel=crossingGuide(drive,'en')!
    return {guide:crossingReplay(drive)!,message:(i:number)=>panel.describe(drive[i]).message}
  }
  const again=replay(200,240)
  expect(again.guide.timeline.filter(m=>m.key==='lookClear')).toEqual([{key:'lookClear',tick:201}])
  expect(again.message(201)).toContain('view points right')
  expect(again.message(347)).toContain('also looked right')
  const held=replay(48,200)
  expect(held.guide.clearLook).toBe(190)
  expect(held.guide.timeline.filter(m=>m.tick===190)).toEqual([{key:'visible',tick:190}])
  expect(held.message(190)).toContain('view points right')
  expect(replay(48,189).guide.clearLook).toBeUndefined()
  const late=replay(400,430)
  expect(late.message(347)).toContain('van hid the pedestrian')
  expect(late.message(401)).toContain('view points right')
  const entry=guide.timeline.find(m=>m.key==='entry')!.tick
  expect(replay(entry-1,entry+20).guide.clearLook).toBeUndefined()
})

it('keeps the first rightward view distinct from the van clearing on its own',()=>{
  const {record}=drive('koivula-stopped-at-crossing',520,320)
  for(const first of [undefined,190,201]) {
    const inputs=record.inputs.map((input,i)=>({...input,look:i+1===first ? 1 as const : 0 as const}))
    const frames=reconstruct({...record,inputs}) as CrossingState[]
    const guide=crossingReplay(frames)!
    expect(guide.blockedLook).toBeUndefined()
    expect(guide.clearLook).toBe(first)
    expect(guide.timeline.filter(m=>m.tick===190)).toEqual([{key:'visible',tick:190}])
    expect(guide.timeline.some(m=>m.key==='lookRight')).toBe(first===201)
    expect(guide.timeline.some(m=>m.key==='lookClear')).toBe(false)
    expect(crossingGuide(frames,'en')!.describe(frames[347]).message).not.toContain('van hid the pedestrian')
  }
})

it('shows a missed stop even if the pedestrian never waited, without duplicating the pass marker',()=>{
  const {tick,phase,guide}=drive('koivula-stopped-at-crossing')
  expect(tick('pass')).toBe(202)
  expect(tick('stopped')).toBeUndefined()
  expect(tick('passed')).toBeUndefined()
  expect(tick('yield')).toBeUndefined()
  expect(guide.observations).toContainEqual({key:'passed',tick:202})
  expect(phase(202)).toBe('pass')
  expect(phase(1099)).toBe('pass')
})

it('records when a walker has to wait as a separate event',()=>{
  const {tick,phase,frames}=drive('koivula-stopped-at-crossing',120,120)
  expect(tick('pass')).toBe(285)
  expect(tick('yield')).toBe(297)
  expect(frames[297].waitingForCar).toBe(true)
  expect(crossingGuide(frames,'sv')!.describe(frames[297]).reading).toContain('Fotgängare · 0 km/h')
  expect(phase(297)).toBe('yield')
  for(const lang of ['fi','sv','en'] as const) {
    const panel=crossingGuide(frames,lang)!
    for(const i of [285,297]) {
      const {label,message}=panel.describe(frames[i])
      expect(label).toBe(panel.timeline.find(m=>m.tick===i)!.label)
      expect(message.startsWith(label)).toBe(true)
    }
  }
})

it('compares braking with the recorded child movement and keeps both controls in sync',()=>{
  const {tick,guide,phase,frames}=drive('koivula-running-child',520)
  const replay=crossingGuide(frames,'fi')!
  expect(replay.describe(frames[1]).reading).toContain('Jarrutus 4,48 s ennen')
  expect(replay.describe(frames[269]).reading).toContain('Lapsi · 0 km/h')
  expect(replay.describe(frames[270]).reading).not.toContain('Lapsi · 0 km/h')
  expect(crossingGuide(frames.slice(0,270),'fi')!.describe(frames[1]).reading).not.toContain('Jarrutus')
  expect(guide.observations).toEqual([{tick:1,key:'brake'},{tick:270,key:'run'}])
  expect(tick('kerb')).toBe(307)
  expect(phase(269)).toBe('child')
  expect(phase(270)).toBe('run')
  expect(phase(466)).toBe('pavement')
  expect(phase(1099)).toBe('speed')
})

it('separates moving with misted glass from waiting for the demister',()=>{
  const early=drive('koivula-pedestrian-cold-start')
  expect(early.tick('mist')).toBeDefined()
  expect(early.phase(early.tick('mist')!)).toBe('mist')
  const safe=drive('koivula-pedestrian-cold-start',360,0,true)
  expect(safe.tick('mist')).toBeUndefined()
  expect(safe.tick('demisted')).toBe(270)
  expect(safe.phase(270)).toBe('demisted')
  const parked=crossingGuide(safe.frames,'en',safe.record.inputs)!
  expect(parked.describe(safe.frames[0]).message).toContain('Switch on the demister')
  expect(parked.describe(safe.frames[269]).message).toContain('Warm air')
  expect(crossingGuide(early.frames,'en',early.record.inputs)!.describe(early.frames[early.tick('mist')!]).message)
    .toContain('Driving with misted windows')
})

it.each(['slush','leaves'] as const)('uses the recorded axles and braking time on %s',season=>{
  const {startZ,endZ}=seasonalPatches[season]
  const [front,rear]=axlePositions
  for(const brakeAt of [0,190]) {
    const {frames,tick,guide}=drive(crossings.scenarios[season].id,550,brakeAt)
    const first=tick('frontOn')!
    expect(first).toBe(frames.findIndex(f=>f.z+front<=startZ))
    expect(tick('allOn')).toBe(frames.findIndex(f=>f.z+rear<=startZ))
    expect(tick('rearOn')).toBe(frames.findIndex(f=>f.z+front<endZ))
    expect(tick('allOff')).toBe(frames.findIndex(f=>f.z+rear<endZ))
    expect(guide.observations.filter(m=>m.key!=='brake').map(m=>m.key)).toEqual(['frontOn','allOn','rearOn','allOff'])
    expect(guide.observations.filter(m=>m.key==='brake')).toEqual([{tick:brakeAt+1,key:'brake'}])
    const partial=crossingReplay(frames.slice(0,tick('rearOn')))!
    expect(partial.observations.some(m=>m.key==='rearOn'||m.key==='allOff')).toBe(false)
    const en=crossingGuide(frames,'en')!
    for (const i of [first,brakeAt+1]) {
      expect(en.describe(frames[i]).reading).toMatch(brakeAt?/Front tyres on patch · Braking [\d.]+ s after/:/Front tyres on patch · Braking [\d.]+ s before/)
    }
    expect(en.describe(frames[brakeAt+1]).reading).toContain('Step onto road')
    expect(crossingGuide(frames.slice(0,first),'en')!.describe(frames[0]).reading).not.toContain('Front tyres on patch')
    for (const language of ['fi','sv','en'] as const) {
      const panel=crossingGuide(frames,language)!
      const speed=(frames[first].speed*3.6).toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})+' km/h'
      expect(panel.timeline.find(m=>m.key==='frontOn')!.label).toContain(speed)
      expect(panel.observations.find(m=>m.tick===first)!.label).toContain(speed)
    }
  }
})

it('keeps both sight line and surface comparisons in an edited van exercise',()=>{
  const record=authoredRecording({...crossingDraft('screened'),conditions:'slush'})
  record.inputs=Array.from({length:1100},(_,i)=>({...neutral,brake:i<600,gas:i>=600}))
  const frames=reconstruct(unpackReplay(packReplay(record))) as CrossingState[]
  const panel=crossingGuide(frames,'en')!
  const reading=panel.describe(frames[1]).reading
  expect(reading).toContain('View cleared · Braking')
  expect(reading).toContain('Front tyres on patch · Braking')
  expect(panel.observations.filter(m=>m.label==='First braking')).toHaveLength(1)
  expect(panel.observations.find(m=>m.label.includes('first tyres'))?.above).toBe(true)
})

it.each(Object.values(crossings.scenarios).map(s=>s.id))('offers localized chronological controls for %s',id=>{
  const {frames,guide}=drive(id)
  expect(guide.timeline.length).toBeGreaterThan(1)
  const ticks=guide.timeline.map(m=>m.tick)
  expect(ticks).toEqual([...ticks].sort((a,b)=>a-b))
  for(const lang of ['fi','sv','en'] as const) {
    const panel=crossingGuide(frames,lang)!
    expect(panel.timeline.filter(m=>m.key!=='closest').map(m=>m.tick)).toEqual(ticks)
    for(const marker of panel.timeline) {
      expect(marker.label.length).toBeGreaterThan(0)
      expect(panel.describe(frames[marker.tick]).message.length).toBeGreaterThan(0)
    }
  }
})

it('leaves other worlds and empty buffers alone',()=>{
  expect(crossingReplay([])).toBeUndefined()
  expect(crossingReplay(reconstruct(newRecording()))).toBeUndefined()
})
