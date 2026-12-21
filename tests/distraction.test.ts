import {beforeAll,describe,expect,it} from 'vitest'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {driveReport,packReplay,unpackReplay} from '../src/learning/history'
import {savedTranslatedTask} from '../src/view/saved-lesson'
import {overtakingCue} from '../src/view/exercises'
import {peltotieFeedback,peltotieReplay} from '../src/view/peltotie-review'
import {peltotieGuide} from '../src/view/peltotie-guide'
import {sectionLabel} from '../src/content/law-reviews'
import {advanceSession,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {prepareCollisions} from '../src/sim/collisions'
import {playRecording} from '../src/sim/headless'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {peltotieText} from '../src/content/peltotie-text'
import {readOvertakingRoads} from '../src/content/overtaking-road'
import {overtaking,startOvertaking,type OvertakingState} from '../src/sim/overtaking'
import {attentionPhase,type DistractionKind} from '../src/sim/distraction'

beforeAll(prepareCollisions)
it.each(Object.values(overtaking.scenarios))('keeps saved grades and translates strengths for $id',variant=>{
  const s={...startOvertaking(85,variant),outcome:'finished' as const}
  const report=driveReport(s,variant.id,variant.title)
  expect(savedTranslatedTask(report)?.id).toBe(variant.id)
  const original=report.assessment
  expect(original.scores.filter(row=>row.strength)).toHaveLength(Object.keys(variant.goals).length)
  for (const language of ['sv','en'] as const) {
    const saved=translateSavedAssessment(original,s,language)
    expect(saved).toEqual(assess(s,language))
    for (const [i,row] of original.scores.entries()) {
      expect(saved.scores[i].grade).toBe(row.grade)
      if (row.strength) {
        expect(saved.scores[i].strength).toBeTruthy()
        expect(saved.scores[i].strength).not.toBe(row.strength)
      }
    }
  }
  expect(report.assessment).toEqual(assess(s))
})
function drive(kind:DistractionKind,controls:(s:OvertakingState)=>Partial<Input>,ticks=2200) {
  const record=newRecording(85,'peltotie-'+kind)
  let state=startRecording(record)
  while (state.outcome==='driving' && state.tick<ticks) {
    if (state.world!=='overtaking') throw Error('Expected Peltotie')
    const input={...neutral,...controls(state)}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  if (state.world!=='overtaking' || !state.distraction) throw Error('Missing distraction')
  return {state,record,d:state.distraction}
}
function follow(s:OvertakingState) {
  const {startTick,releaseTick}=s.hardBrake!
  const wait=s.tick>=startTick+10 && s.tick<releaseTick+120
  return {gas:!wait && s.speed<(s.tick<startTick ? 14 : 12),brake:wait}
}
describe.each(['phone','passenger'] as const)('Peltotie %s',kind=>{
  it('lets the learner ignore or defer the request and follow the braking lead car safely',()=>{
    for (const action of [undefined,'defer'] as const) {
      const {state,d,record}=drive(kind,s=>({...follow(s),attention:s.tick===158?action:undefined}))
      expect(state).toMatchObject({outcome:'finished',events:[]})
      expect(d.deferredAt).toBe(action ? 159 : null)
      expect(d.awayMetres).toBe(0)
      const frames=reconstruct(record)
      const choices=peltotieGuide(frames,'en',record.inputs)!.observations.filter(m=>m.key==='ignored' || m.key==='deferred')
      expect(choices).toEqual([action ? {key:'deferred',tick:159,label:'Reading postponed until a break'} :
        {key:'ignored',tick:d.cueTick+5*HZ,label:'The prompt closed without a response'}])
    }
  })
  it('distinguishes a timeout from an explicit return on the last tick of a saved replay',()=>{
    for (const manual of [false,true]) {
      const {record}=drive(kind,s=>({...follow(s),attention:s.tick===158?'engage':manual && s.tick===398?'return':undefined}),450)
      const saved=unpackReplay(packReplay(record))
      const frames=reconstruct(saved)
      for (const lang of ['fi','sv','en'] as const) {
        const guide=peltotieGuide(frames,lang,saved.inputs)!
        const copy=peltotieText[lang]
        expect(guide.observations.find(m=>m.key==='returned')).toEqual({key:'returned',tick:399,label:manual ? copy.returned : copy.expired})
        expect(guide.observations.some(m=>m.key==='ignored')).toBe(false)
      }
    }
  })
  it('keeps the normal following and braking cues outside the offer and preserves instructor levels',()=>{
    const {record}=drive(kind,follow,450)
    const frames=reconstruct(record) as OvertakingState[]
    const short=peltotieGuide(frames.slice(0,450),'en',record.inputs.slice(0,449))!
    expect(short.observations.some(m=>m.key==='ignored')).toBe(false)
    for(const language of ['fi','sv','en'] as const){
      const cue=(tick:number,coach=true)=>overtakingCue(frames[tick],(key,lang)=>lang+'-'+key,language,coach)
      const copy=peltotieText[language]
      expect(cue(149)).not.toContain('spotHazard')
      expect(cue(150)).toContain(copy.defer[kind]+' ('+language+'-spotHazard)')
      expect(cue(150,false)).toBe(cue(149,false))
      expect(cue(239)).not.toContain(copy.braking)
      expect(cue(240)).toContain(language+'-brake')
      expect(cue(240)).toContain(copy.braking)
      expect(cue(450)).not.toContain('spotHazard')
    }
  })
  it('records the actual duration, distance and gaze while controls and traffic keep moving',async()=>{
    const {state,record,d}=drive(kind,s=>({...follow(s),attention:s.tick===158?'engage':s.tick===258?'return':undefined}))
    expect(state.events.map(e=>e.rule)).toEqual([kind])
    expect(assess(state).events[0]).toMatchObject({area:'Oman toiminnan hallinta',tick:159})
    expect(d).toMatchObject({engagedAt:159,returnedAt:259,awayTicks:100})
    const frames=reconstruct(unpackReplay(packReplay(record)))
    expect(frames[240]).toMatchObject({gaze:kind==='phone'?'down':'right',lead:{braking:true}})
    expect(frames[259].gaze).toBe('forward')
    expect(d.awayMetres).toBeCloseTo(frames[158].z-frames[258].z,8)
    const saved=assess(state)
    for (const language of ['sv','en'] as const) {
      const {labels}=peltotieReplay(state,peltotieGuide(frames,language,record.inputs)!.observations,[{tick:159,label:'gaze'}],language)
      expect(labels.get(159)).toMatch(/^gaze · /)
      expect(labels.has(259)).toBe(true)
      expect(labels.has(240)).toBe(true)
      expect([...labels.keys()]).toEqual([...labels.keys()].sort((a,b)=>a-b))
      const feedback=peltotieFeedback(state,language)
      expect(feedback.body).toContain(language==='sv'?'1,7 s':'1.7 s')
      expect(feedback.body).toContain(d.awayMetres.toLocaleString(language,{maximumFractionDigits:1})+' m')
      expect(feedback.tip).toContain(state.gapAtBrake!.toLocaleString(language,{maximumFractionDigits:1})+' m')
      const translated=translateSavedAssessment(saved,state,language)
      expect(translated.events[0].tick).toBe(159)
      expect(translated.events[0].title).not.toBe(saved.events[0].title)
      expect(sectionLabel(translated.events[0].section,language)).not.toContain('harjoituksen')
      expect(translated.scores.find(row=>row.area==='Oman toiminnan hallinta')?.strength).toBeUndefined()
    }
    expect((await playRecording(packReplay(record))).state).toEqual(state)
  })
  it('ignores out-of-window choices, restores attention automatically and respects early return',()=>{
    const {d}=drive(kind,s=>({...follow(s),attention:s.tick===10 || s.tick===450?'engage':undefined}),600)
    expect(d.engagedAt).toBeNull()
    const {d:auto}=drive(kind,s=>({...follow(s),attention:s.tick===158?'engage':undefined}),450)
    expect(auto.returnedAt).toBe(auto.engagedAt!+240)
    expect(attentionPhase(auto,450)).toBe('over')
  })
})
function park(s:OvertakingState): Partial<Input> {
  const t=s.tick
  return {steer:t>=270 && t<275 ? 1 : t>=345 && t<350 ? -1 : 0,signal:t===250?'right':undefined,
    brake:t>=400,selectGear:t>400 && s.speed===0?'P':undefined}
}
it('requires a stationary parked car fully off the road and records the actual rest stop',()=>{
  const {state,d,record}=drive('fatigue',park)
  expect(state).toMatchObject({outcome:'finished',speed:0,gear:'P',events:[]})
  expect(d.enteredAt).toBeGreaterThan(d.cueTick)
  const key=(action:string)=>action==='park'?'P5':'R'
  const frames=reconstruct(record) as OvertakingState[]
  expect(overtakingCue(frames[d.cueTick],key,'sv')).toContain('Blinka höger (R)')
  expect(overtakingCue(frames[d.enteredAt!],key,'en')).not.toContain('select P')
  expect(overtakingCue(frames.at(-2)!,key,'en')).toContain('select P (P5)')
  const labels=peltotieReplay(state,peltotieGuide(frames,'en',record.inputs)!.observations,[],'en').labels
  expect(labels.get(d.enteredAt!)).toContain('Car in the rest area')
  expect(labels.get(state.tick)).toContain('Parked to rest')
  expect(frames.at(-1)).toEqual(state)
  const {state:unsignaled}=drive('fatigue',s=>({...park(s),signal:undefined}))
  expect(unsignaled.events.map(e=>e.rule)).toEqual(['restSignal'])
  const {state:inLane}=drive('fatigue',s=>({brake:true,selectGear:s.speed===0?'P':undefined}),900)
  expect(inLane).toMatchObject({outcome:'driving',gear:'P',distraction:{enteredAt:null}})
})
it('grades continuing past the rest area, and validates the drivable bay against the road map',()=>{
  const {state}=drive('fatigue',()=>({}))
  expect(state.outcome).toBe('danger')
  expect(assess(state).events).toMatchObject([{tick:state.tick,severity:'vaaratilanne'}])
  const file=structuredClone(overtaking)
  file.map.restArea.width=1
  expect(()=>readOvertakingRoads(file)).toThrow('restArea')
  const road=readOvertakingRoads(overtaking)
  expect(road.get('peltotie-fatigue')!.surfaces).toHaveLength(road.get('peltotie-phone')!.surfaces.length+1)
})
