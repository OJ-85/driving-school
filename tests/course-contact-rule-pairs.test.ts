import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {stoppingContact} from '../src/content/stopping-feedback'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {bayContactPoint,courseContact,prepareCourseCollisions} from '../src/sim/course-collisions'
import {course,drills} from '../src/sim/practice'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {bodyPoint,neutral,type Input} from '../src/sim/vehicle'
import {stoppingGuide} from '../src/view/stopping-guide'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)

type Variant='stop'|'combined'|'reverse'
type Leg='forward'|'reverse'
function drive(variant:Variant,fail?:Leg,steer:-1|0|1=0,omitMirror=false) {
  const record=newRecording(85,drills[variant].id)
  let state=startRecording(record),ticks=0
  if(state.world!=='course') throw Error('Expected the practice course')
  while(state.outcome==='driving' && state.tick<1500) {
    const back=state.phase==='reverse'
    const gear=back?'R':'D'
    const brake=back ? state.z>=5 : state.z< -4
    let action:Partial<Input>
    if(back && !omitMirror && !state.sawMirror) action={brake:true,check:'mirror-center'}
    else if(back && !state.sawShoulder) action={brake:true,check:'shoulder-right'}
    else if(state.gear!==gear) action={brake:true,selectGear:gear}
    else if(back && state.reverseEntry && !state.speed) action={brake:true,selectGear:'P'}
    else if(fail===state.phase) action={gas:true,steer:ticks++<(back?67:80)?steer:0}
    else action={gas:!brake,brake}
    const input={...neutral,...action}
    record.inputs.push(input)
    const next=advanceSession(state,input,record.version)
    if(next.world!=='course') throw Error('Unexpected change of world')
    state=next
  }
  return {state,record}
}

const handling='Ajoneuvon käsittely'
for(const [variant,leg] of [['stop','forward'],['reverse','reverse'],['combined','forward'],['combined','reverse']] as const) {
  for(const steer of [-1,0,1] as const) {
    const back=leg==='reverse', contact=steer?'cone':'edge'
    it(variant+' '+leg+' · '+contact+' with steering '+steer+' isolates the first contact',()=>{
      const clean=drive(variant),bad=drive(variant,leg,steer)
      const frames=replayDrive(bad),safe=replayDrive(clean)
      expect(frames[0]).toEqual(safe[0])
      expect(clean.state).toMatchObject({outcome:'finished',eventTick:null,contact:null})
      const success=assess(clean.state)
      expect(success.events).toEqual([])
      expect(success.scores.find(row=>row.area===handling)?.grade).toBe(5)
      const {state}=bad, tick=state.tick
      expect(state).toMatchObject({outcome:'collision',eventTick:tick,contact,uncheckedReverseTick:null})
      expect(courseContact(frames[tick-1],false)).toBeNull()
      expect(assess(frames[tick-1]).events).toEqual([])
      expect(courseContact(frames[tick],false)).toBe(contact)
      const event=checkFinding(state,tick,{
        title:steer?'Osuma kartioon':'Osuma radan reunaan',area:handling,severity:'vakava virhe',
        section:'Harjoitusradan tavoite',tip:back?'Peruutus':'Ajo eteenpäin',
      },2)
      const scored=assess(state)
      expect(scored.suggestion).toBe(back ? drills.reverse.id : drills.stop.id)
      expect(event.lawCheckedOn).toBeUndefined()
      const evidence=stoppingContact(state,'en')!
      const side=steer<0?' left corner':steer>0?' right corner':''
      expect(evidence.reading).toBe((back?'Rear':'Front')+side+' · '+
        (back?'Reversing · 10.8':steer?'Driving forwards · 17.4':'Driving forwards · 32.4')+' km/h')
      const expected=bodyPoint(state,.9*steer,back?2.2:-2.2)
      expect(evidence.point.x).toBeCloseTo(expected.x,6)
      expect(evidence.point.z).toBeCloseTo(expected.z,6)
      for(const lang of ['fi','sv','en'] as const) {
        const impact=stoppingContact(state,lang)!
        const guide=stoppingGuide(frames,lang,bad.record.inputs)!
        expect(guide.timeline.at(-1)).toMatchObject({tick,view:'above'})
        expect(guide.describe(frames[tick])).toMatchObject({reading:impact.reading,message:impact.advice})
        expect(guide.describe(frames[tick-1]).reading).not.toContain('km/h')
        const translated=translateSavedAssessment(scored,state,lang)
        expect(translated.events).toEqual(assess(state,lang).events)
        expect(translated.weakest?.worst?.tip).toBe(impact.tip)
      }
    })
  }
}

it('keeps the missed mirror at departure separate from a later reversing collision',()=>{
  const bad=drive('combined','reverse',1,true)
  const frames=replayDrive(bad)
  const {events,weakest}=assess(bad.state,'en')
  expect(events).toHaveLength(2)
  expect(events[0]).toMatchObject({title:'Mirror check missed',tick:frames.findIndex(f=>f.speed<0)})
  expect(events[1]).toMatchObject({title:'Cone contact',tick:bad.state.tick})
  expect(bad.state.eventTick).toBe(events[0].tick)
  expect(weakest?.worst).toEqual(events[1])
})

it('preserves older contact advice and custom notes when translating a saved report',()=>{
  const {state}=drive('stop','forward',1)
  const report=assess(state)
  const prior={...report.events[0],tip:assessmentText.fi.contactTip}
  const note={...prior,tip:'Oma havainto'}
  for(const lang of ['sv','en'] as const) {
    const saved=translateSavedAssessment({...report,events:[prior,note]},state,lang)
    expect(saved.events).toEqual([{...prior,title:assessmentText[lang].coneRule,tip:assessmentText[lang].contactTip},note])
  }
})

it('finds side contact on a rotated body and avoids guessing a point for an inconsistent pose',()=>{
  const [x,z]=course.cones[0]
  for(const direction of [-1,1]) {
    const pose={x,z:z-direction*1.1,heading:Math.PI/2}
    expect(courseContact(pose,false)).toBe('cone')
    expect(bayContactPoint(pose,'cone')?.part).toBe(direction<0?'left':'right')
    expect(bayContactPoint(pose,'edge')).toBeUndefined()
  }
  expect(bayContactPoint({x:0,z:0,heading:0},'cone')).toBeUndefined()
})
