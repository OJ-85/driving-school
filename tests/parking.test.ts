import { beforeAll, expect, it } from 'vitest'
import { bayDriver, driveParking } from './parking-driver'
import { prepareCollisions } from '../src/sim/collisions'
import { parking, parkingCrosswalkPosition, parkingJunctionPosition, parkingPosition, parkingSignAt, startParking, stepParking } from '../src/sim/parking'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { sectionLabel } from '../src/content/law-reviews'
import { signName } from '../src/content/sign-name'
import { guidedTaskText } from '../src/content/guided-task-translations'
import { parkingFeedback, parkingMoment, parkingReplay } from '../src/view/parking-review'
import { parkingCue } from '../src/view/exercises'
import { savedTranslatedTask } from '../src/view/saved-lesson'
import { readParkingRoads } from '../src/content/parking-road'
import { driveReport, packReplay, unpackReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'

beforeAll(prepareCollisions)

it('explains the configured parking targets and leaves alignment undated',()=>{
  const {maxAlignmentDegrees,rearCheckSeconds}=parking.triggers
  const end={...startParking(parking.scenarios.parallel),events:[
    {tick:15,rule:'rear' as const},{tick:120,rule:'alignment' as const}]}
  for(const lang of ['fi','sv','en'] as const) {
    const [look,alignment]=assess(end,lang).events
    expect(look.tip).toContain(rearCheckSeconds+' s')
    expect(look.section).toContain('harjoituksen')
    expect(alignment.tip).toContain(maxAlignmentDegrees+'°')
    expect(alignment.lawCheckedOn).toBeUndefined()
  }
})

it('translates the former kerb alignment finding only when its saved wording still matches',()=>{
  const end={...startParking(parking.scenarios.junction),events:[{tick:120,rule:'curbAlignment' as const}]}
  const saved=assess(end)
  const row=saved.events[0]
  row.title='Auto jäi vinoon kadun reunaan'
  row.tip=parking.rules.curbAlignment.tip
  expect(translateSavedAssessment(saved,end,'en').events).toEqual(assess(end,'en').events)
  row.title='Oma arvio'
  expect(translateSavedAssessment(saved,end,'en').events[0]).toEqual(row)
})

it.each(Object.values(parking.scenarios))('localizes saved strengths, instructions and grades for $id',variant=>{
  const start=startParking(variant)
  const end={...start,outcome:'finished' as const}
  const report=driveReport(end,variant.id,variant.title)
  const task=savedTranslatedTask(report)!
  expect(task.id).toBe(variant.id)
  const original=report.assessment
  for (const language of ['sv','en'] as const) {
    expect(guidedTaskText(task,language).title).not.toBe(task.title)
    expect(parkingCue(start,undefined,language)).not.toBe(parkingCue(start))
    const saved=translateSavedAssessment(original,end,language)
    expect(saved).toEqual(assess(end,language))
    expect(saved.scores.map(row=>row.grade)).toEqual(original.scores.map(row=>row.grade))
    const strengths=saved.scores.filter(row=>row.strength).map(row=>row.strength)
    expect(strengths).toHaveLength(2)
    for (const text of strengths) expect(Object.values(variant.goals)).not.toContain(text)
    if ('curbTask' in variant || 'junction' in variant || 'crosswalk' in variant) {
      expect(strengths.join(' ')).not.toMatch(/marked bay|markerade rutan/)
      expect(parkingCue({...start,signal:'right'},(_,lang)=>lang+'-Y',language)).toContain(language+'-Y')
    }
  }
})

it('preserves all saved parking events and translates their titles, tips and references',()=>{
  const rules=Object.keys(parking.rules) as (keyof typeof parking.rules)[]
  const end={...startParking(parking.scenarios.disc),tick:rules.length,outcome:'off-route' as const,
    events:rules.map((rule,i)=>({rule,tick:i+1}))}
  const original=assess(end)
  for (const language of ['sv','en'] as const) {
    const saved=translateSavedAssessment(original,end,language)
    expect(saved.events).toHaveLength(rules.length)
    expect(saved).toEqual(assess(end,language))
    for (const [i,event] of saved.events.entries()) {
      expect(event.tick).toBe(original.events[i].tick)
      expect(event.title).not.toBe(original.events[i].title)
      expect(event.tip).not.toBe(original.events[i].tip)
      expect(sectionLabel(event.section,language)).not.toMatch(/harjoituksen|kohta| ja |Tieliikennelaki|liite/i)
      expect(sectionLabel(event.section,'en')).not.toContain('§')
    }
  }
})

it.each([[617,undefined],[630,undefined],[600,'discTime'],[660,'discTime'],['none','discMissing']] as const)(
  'drives into the signed space, sets the disc to %s and replays the decision',async (shown,rule) => {
    const variant = parking.scenarios.disc
    let state = startParking(variant)
    const recording = newRecording(85,variant.id)
    while (state.outcome === 'driving') {
      const t = state.tick
      const input:Input = {...neutral,gas:t >= 8 && t < 185,steer:t >= 60 && t < 72 ? 1 : t >= 92 && t < 98 ? -1 : 0,
        brake:t >= 420}
      if (t === 0) { input.signal = 'right'; input.parkingDisc = 660 }
      if (t >= 420 && !state.speed) input.selectGear = 'P'
      if (state.disc?.arrival !== undefined) input.parkingDisc = shown
      recording.inputs.push(input)
      state = stepParking(state,input)
    }
    expect(state).toMatchObject({outcome:rule ? 'off-route' : 'finished',gear:'P',disc:{arrival:617,shown}})
    expect(state.events.map(event => event.rule)).toEqual(rule ? [rule] : [])
    expect((await playRecording(packReplay(recording))).state).toEqual(state)
    const frames = reconstruct(recording)
    expect(frames.at(-1)).toEqual(state)
    expect(frames.at(-2)).toMatchObject({outcome:'driving',disc:{arrival:617}})
    expect(frames.at(-2)).not.toHaveProperty('disc.shown')
    for (const language of ['sv','en'] as const) {
      const {arrival,labels}=parkingReplay(frames,[],language)
      expect(arrival).toEqual({tick:state.disc!.stoppedAtTick,minute:617})
      expect(labels.get(arrival!.tick)).toContain('10:17')
      expect(labels.get(state.tick-1)).toContain('P ')
      expect(labels.get(state.tick)).toBe(language==='en' ? (shown==='none' ? 'No parking disc' :
        'Parking disc '+String(Math.floor(shown/60))+':'+String(shown%60).padStart(2,'0')) : parkingMoment(state,language).split(' · ').at(-1))
      const result=parkingFeedback(state,language)
      expect(result.body).toContain('10:17')
      expect(result.tip).toMatch(/10:30.*11:00/)
      if(rule) {
        const [saved]=translateSavedAssessment(assess(state),state,language).events
        expect(saved.tip).toContain(result.body)
        expect(saved.tip).toContain(result.tip)
        expect(saved.lawCheckedOn).toBe('2026-12-19')
        expect(saved.section).toContain(rule==='discMissing'?'40 § 1 mom.':'40 § 2 mom.')
      }
    }
  })

it('keeps the parking arrival time while waiting to select P or set the disc',() => {
  const start = {...startParking(parking.scenarios.disc),tick:3598,x:2.55,z:-10,beganTurn:true,speed:0.001}
  const stopped = stepParking(start,{...neutral,brake:true})
  const parked = stepParking({...stopped,tick:3601},{...neutral,brake:true,selectGear:'P'})
  expect(parked.disc).toMatchObject({stoppedAtTick:3599,arrival:617})
  const waiting = stepParking(parked,{...neutral,gas:true,selectGear:'D'})
  expect(waiting).toMatchObject({speed:0,gear:'P',disc:parked.disc,outcome:'driving'})
  const prohibited = stepParking({...stopped,z:0},{...neutral,brake:true,selectGear:'P',parkingDisc:630})
  expect(prohibited).toMatchObject({outcome:'off-route',events:[{rule:'noParking'}]})
  expect(prohibited.disc?.arrival).toBeUndefined()
})

it.each([
  [215,'before',undefined], [250,'before','junctionGap'], [340,'in','junctionArea'],
  [430,'after','junctionGap'], [500,'after',undefined],
] as const)('drives to a T-junction parking choice at tick %i and reproduces its clearance',async (stop,side,rule) => {
  const variant = parking.scenarios.junction
  let state = startParking(variant)
  const recording = newRecording(85,variant.id)
  while (state.outcome === 'driving') {
    const t = state.tick
    const input:Input = {...neutral,gas:t >= 8 && t < 185,
      steer:t >= 60 && t < 72 ? 1 : t >= 92 && t < (stop === 215 ? 96 : 98) ? -1 : 0,brake:t >= stop}
    if (t === 0) input.signal = 'right'
    if (t >= stop && !state.speed) input.selectGear = 'P'
    recording.inputs.push(input)
    state = stepParking(state,input)
  }
  expect(state).toMatchObject({outcome:rule ? 'off-route' : 'finished',gear:'P'})
  expect(parkingJunctionPosition(state)).toMatchObject({side,tooClose:!!rule})
  for (const language of ['fi','sv','en'] as const) {
    const caption=parkingMoment(state,language).split(' · ').at(-1)!
    if (side!=='in') expect(parkingFeedback(state,language).body).toContain(caption)
    expect(parkingReplay(reconstruct(recording),[],language).labels.get(state.tick)).toContain(caption)
  }
  expect(state.events.map(event => event.rule)).toEqual(rule ? [rule] : [])
  expect((await playRecording(packReplay(recording))).state).toEqual(state)
  expect(reconstruct(recording).at(-1)).toEqual(state)
})

it('measures five metres from either extended edge to the nearest corner and keeps the opposite kerb continuous',() => {
  const variant = parking.scenarios.junction
  const {junction} = variant
  const start = {...startParking(variant),x:2.55,beganTurn:true}
  const commit:Input = {...neutral,brake:true,selectGear:'P'}
  for (const direction of [-1,1]) {
    const z = junction.z+direction*(junction.width/2+5+2.2)
    expect(stepParking({...start,z},commit)).toMatchObject({outcome:'finished',events:[]})
    const angled = {...start,z,heading:0.1}
    expect(stepParking(angled,commit).events.map(e => e.rule)).toEqual(['junctionGap'])
    expect(stepParking(angled,{...neutral,brake:true})).toMatchObject({outcome:'driving',events:[]})
  }
  const west = {...start,x:-parking.map.roadHalfWidth-7.2,z:junction.z,heading:-Math.PI/2}
  expect(parkingJunctionPosition(west)).toMatchObject({side:'side-street',tooClose:false})
  expect(stepParking({...west,x:-parking.map.roadHalfWidth},neutral).outcome).toBe('driving')
  expect(stepParking({...start,x:parking.map.roadHalfWidth,z:junction.z},neutral).outcome).toBe('collision')
})

it.each([
  ['passenger',250,'C37','noStopping'],['passenger',305,'C38',undefined],['passenger',420,'E2',undefined],
  ['shopping',250,'C37','noStopping'],['shopping',305,'C38','noParking'],['shopping',420,'E2',undefined],
] as const)('drives the %s task to tick %i and applies %s at the curb',async (key,stop,sign,rule) => {
  const variant = parking.scenarios[key]
  let state = startParking(variant)
  const recording = newRecording(85,variant.id)
  while (state.outcome === 'driving') {
    const t = state.tick
    const input:Input = {...neutral,gas:t >= 8 && t < 185,steer:t >= 60 && t < 72 ? 1 : t >= 92 && t < 98 ? -1 : 0,
      brake:t >= stop}
    if (t === 0) input.signal = 'right'
    if (t >= stop && !state.speed) input.selectGear = 'P'
    recording.inputs.push(input)
    state = stepParking(state,input)
  }
  expect(parkingSignAt(state)).toBe(sign)
  const frames=reconstruct(unpackReplay(packReplay(recording)))
  for (const language of ['fi','sv','en'] as const) {
    const first=frames.findIndex(f=>f.world==='parking' && parkingSignAt(f)===sign)
    const label=sign+' · '+signName(sign,language)
    expect(parkingReplay(frames,[],language).labels.get(first)).toBe(label)
    expect(parkingFeedback(state,language).body).toContain(label)
    expect(parkingMoment(state,language)).toContain(signName(sign,language))
  }
  expect(state).toMatchObject({outcome:rule ? 'off-route' : 'finished',gear:'P'})
  expect(state.events.map(event => event.rule)).toEqual(rule ? [rule] : [])
  expect((await playRecording(packReplay(recording))).state).toEqual(state)
  expect(reconstruct(recording).at(-1)).toEqual(state)
})

it('ends each restriction when the full car clears the following sign, on the posted side only', () => {
  const start = {...startParking(parking.scenarios.passenger),x:2.55,beganTurn:true}
  const {noParkingZ,parkingPlaceZ} = parking.map.shopFront
  for (const [z,preceding,next] of [[noParkingZ,'C37','C38'],[parkingPlaceZ,'C38','E2']] as const) {
    const beyond = {...start,z:z-2.2}
    expect(parkingSignAt(beyond)).toBe(next)
    expect(parkingSignAt({...beyond,heading:0.1})).toBe(preceding)
    expect(parkingSignAt({...beyond,z:beyond.z+0.01})).toBe(preceding)
    expect(parkingSignAt({...start,z,x:-2.55})).toBeUndefined()
  }
  const halt = stepParking({...start,z:7,speed:0.001},{...neutral,brake:true})
  expect(halt).toMatchObject({gear:'D',outcome:'driving',events:[{rule:'noStopping',tick:1}]})
  expect(stepParking(halt,{...neutral,brake:true}).events).toEqual(halt.events)
})

it.each([[290,'finished'],[410,'off-route']] as const)('drives to the shopfront and assesses the crossing distance when parking at tick %i', async (stop,outcome) => {
  const variant = parking.scenarios.crosswalk
  let state = startParking(variant)
  const record = newRecording(85,variant.id)
  while (state.outcome === 'driving') {
    const t = state.tick
    const input:Input = {...neutral,gas:t >= 8 && t < 145,steer:t >= 60 && t < 72 ? 1 : t >= 92 && t < 96 ? -1 : 0,
      brake:t >= stop}
    if (t === 0) input.signal = 'right'
    if (t >= stop && !state.speed) input.selectGear = 'P'
    record.inputs.push(input)
    state = stepParking(state,input)
  }
  expect(state).toMatchObject({outcome,gear:'P',speed:0})
  expect(state.events.map(event => event.rule)).toEqual(outcome === 'finished' ? [] : ['crosswalkGap'])
  expect(reconstruct(record).at(-1)).toEqual(state)
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('measures the full angled body, distinguishes the far side and only judges a committed parking choice', () => {
  const variant = parking.scenarios.crosswalk
  const start = {...startParking(variant),x:2.55,beganTurn:true}
  const near = variant.crosswalk.z + variant.crosswalk.depth/2
  const park:Input = {...neutral,brake:true,selectGear:'P'}
  const atFive = {...start,z:near+5+2.2}
  expect(stepParking(atFive,park)).toMatchObject({outcome:'finished',events:[]})
  expect(stepParking({...atFive,heading:0.1},park).events.map(e => e.rule)).toContain('crosswalkGap')
  const tooNear = {...atFive,z:atFive.z-0.01}
  const justShort=stepParking({...atFive,z:atFive.z-0.0001},park)
  for (const [language,caption] of [['fi','4,99 m ennen suojatietä'],['sv','4,99 m före övergångsstället'],['en','4.99 m before the crossing']] as const) {
    expect(parkingFeedback(justShort,language).body).toContain(caption)
    expect(parkingMoment(justShort,language)).toContain(caption)
    const [saved]=translateSavedAssessment(assess(justShort),justShort,language).events
    expect(saved.tip).toContain(caption)
    expect(saved.lawCheckedOn).toBe('2026-12-19')
  }
  expect(stepParking(tooNear,{...neutral,brake:true})).toMatchObject({outcome:'driving',events:[]})
  expect(stepParking(tooNear,park).events.map(e => e.rule)).toEqual(['crosswalkGap'])
  expect(stepParking({...start,z:near+1},park).events.map(e => e.rule)).toEqual(['onCrosswalk'])
  const after = {...start,z:variant.crosswalk.z-variant.crosswalk.depth/2-3}
  expect(parkingCrosswalkPosition(after)).toMatchObject({side:'after',tooClose:false})
  expect(stepParking(after,park).events.map(e => e.rule)).toEqual(['curbPosition'])
})

it.each(['square','angled','parallel'] as const)('drives the %s maneuver, parks and reproduces the complete drive', key => {
  const {state:s,record:recording} = driveParking(key,bayDriver(key))
  expect(s).toMatchObject({outcome:'finished',gear:'P',speed:0,events:[],reversedIntoSpace:key==='parallel'})
  expect(parkingPosition(s)).toEqual({inside:true,aligned:true})
  const frames=reconstruct(unpackReplay(packReplay(recording)))
  expect(frames.at(-1)).toEqual(s)
  const {labels}=parkingReplay(frames,[{tick:1,label:'Mirror'}],'en')
  expect(labels.get(1)).toBe('Mirror · Right indicator on')
  expect(labels.get(s.tick)).toBe('P selected')
  expect([...labels.keys()]).toEqual([...labels.keys()].sort((a,b)=>a-b))
  const reverse=frames.findIndex(f=>f.speed<0)
  const entry=frames.findIndex(f=>f.world==='parking' && f.reversedIntoSpace)
  if (key==='parallel') {
    expect(labels.get(reverse)).toContain('Reversing started')
    expect(labels.get(entry)).toContain('Rear axle crossed into the space')
    expect(entry).toBeGreaterThan(reverse)
  } else expect([...labels.values()].join(' ')).not.toMatch(/Reversing|Rear axle/)
})
it('grades the missing signal and rear observation even when the final parallel position is correct', () => {
  const {state:s,record:recording} = driveParking('parallel',bayDriver('parallel',{signal:false,check:false}))
  expect(s.events.map(e=>e.rule)).toEqual(['rear','signal'])
  expect(assess(s).suggestion).toBe(s.scenarioId)
  for (const event of s.events) expect(reconstruct(recording)[event.tick].eventTick).not.toBeNull()
})
it('requires the full vehicle inside the marked space, correct heading and actual reverse entry', () => {
  const v = parking.scenarios.parallel, s = startParking(v)
  const commit = {...neutral,brake:true,selectGear:'P' as const}
  const grade = (x:number,heading:number) => stepParking({...s,beganTurn:true,x,z:v.space.z,heading},commit)
  expect(grade(v.space.x-0.7,0).events.map(e=>e.rule)).toContain('position')
  expect(grade(v.space.x,Math.PI).events.map(e=>e.rule)).toContain('alignment')
  expect(grade(v.space.x,0)).toMatchObject({outcome:'off-route',events:[{rule:'reverse'}]})
  expect(stepParking({...s,speed:1},commit)).toMatchObject({gear:'D',outcome:'driving'})
})
it('distinguishes contact with a parked car from contact with the pavement', () => {
  const v = parking.scenarios.angled, s = startParking(v)
  const hit = stepParking({...s,...v.traffic[0],heading:Math.PI/4},neutral)
  expect(hit).toMatchObject({outcome:'collision',events:expect.arrayContaining([{tick:1,rule:'contact'}])})
  const kerb = stepParking({...s,x:parking.map.roadHalfWidth+v.bayWidth,z:0},neutral)
  expect(kerb).toMatchObject({outcome:'collision',events:expect.arrayContaining([{tick:1,rule:'kerb'}])})
})
it('rejects overlapping spaces or a painted space protruding over the kerb', () => {
  const overlap = structuredClone(parking)
  overlap.scenarios.parallel.traffic[0].z = -4
  expect(() => readParkingRoads(overlap)).toThrow('.traffic')
  const bad = structuredClone(parking)
  bad.scenarios.angled.bayWidth -= 2
  expect(() => readParkingRoads(bad)).toThrow('.space')
})
