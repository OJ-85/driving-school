import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {course,practiceTrack} from '../src/content/course-scenarios'
import {steeringFinding} from '../src/content/steering-feedback'
import {keyboardSteer} from '../src/controls/steering'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {coneRadius,prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills} from '../src/sim/practice'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {clearedBypass} from '../src/sim/risk-track-guidance'
import {neutral,type Input} from '../src/sim/vehicle'
import {avoidanceGuide} from '../src/view/avoidance-guide'
import {handlingReplay} from '../src/view/handling-review'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)
type Variant='avoidanceDry'|'avoidanceSnow'|'avoidanceIce'|'assistComparison'

// Signed durations for the initial steering key and the return at tick 260.
function drive(variant:Variant,first:number,back=0,mode?:'reverse'|'neutral') {
  const assists=variant==='assistComparison'?{abs:true,esc:true}:undefined
  const record=newRecording(85,drills[variant].id,undefined,undefined,assists)
  let state=startRecording(record),wheel=0
  while(state.outcome==='driving' && state.tick<1200) {
    if(state.world!=='course') throw Error('Expected the practice course')
    const t=state.tick
    wheel=keyboardSteer(wheel,t<Math.abs(first)?first<0?-1:1:t>=260 && t<260+back?-1:0,state.speed)
    const input:Input=mode==='reverse'?{...neutral,selectGear:'R',gas:state.gear==='R',brake:state.gear==='D'}:
      {...neutral,steer:wheel,...(mode==='neutral' && t>240 && {selectGear:'N' as const})}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  if(state.world!=='course' || state.drill!=='avoidance') throw Error('Expected avoidance')
  return {state,record}
}

const bypass='Gate 1 · Bypass · ',back='Gate 2 · Return · '
it.each(['avoidanceDry','avoidanceSnow','avoidanceIce','assistComparison'] as const)(
  'pairs clean gates with obstacle, left and right cones, both misses and track edges on %s',variant=>{
    const ice=variant==='avoidanceIce',assist=variant==='assistComparison'
    const clean=drive(variant,ice?17:assist?15:14,ice||assist?30:20)
    const good=replayDrive(clean)
    expect(clean.state.outcome).toBe('finished')
    expect(assess(clean.state)).toMatchObject({events:[],weakest:undefined})
    const guide=avoidanceGuide(good,'en',clean.record.inputs)!
    expect(guide.timeline.map(m=>m.key)).toEqual(['steer','centre-1','clear','centre-2','finish'])
    expect(guide.timeline[2].tick).toBe(good.findIndex(clearedBypass))
    const cases=[
      [0,0,'Obstacle row','cone'],
      [ice||assist?12:11,0,bypass+'left cone','cone'],
      [ice?60:assist?26:25,0,bypass+'right cone','cone'],
      [ice?17:assist?15:14,ice?60:variant==='avoidanceDry'?30:40,back+'left cone','cone'],
      [ice?17:15,20,back+'right cone','cone'],
      [-30,0,bypass+'Cone gate missed · too far left',null],
      [ice?44:assist?25:24,0,bypass+'Cone gate missed · too far right',null],
      [ice?19:assist?15:14,ice?60:assist?50:variant==='avoidanceDry'?40:30,back+'Cone gate missed · too far left',null],
      [ice?16:14,0,back+'Cone gate missed · too far right',null],
      [-400,0,'Left edge','edge'],[400,0,'Right edge','edge'],[0,0,'Start boundary','edge','reverse'],
      [ice?17:15,0,bypass+'Cone gate missed · Gear was not D',null,'neutral'],
    ] as const
    for(const [first,second,title,contact,mode] of cases) {
      const bad=drive(variant,first,second,mode)
      const {state,record}=bad,{tick}=state
      expect({...record,inputs:[]}).toEqual({...clean.record,inputs:[]})
      const frames=replayDrive(bad)
      expect(frames[0]).toEqual(good[0])
      expect(frames[tick-1]).toMatchObject({eventTick:null,outcome:'driving'})
      expect(state,title).toMatchObject({contact,eventTick:tick,outcome:contact?'collision':'off-route'})
      const finding=steeringFinding(state,'en')!
      expect(finding.title).toContain(title)
      if(contact==='cone') {
        const {x,z}=finding.point!
        const cones=practiceTrack(undefined,true).cones
        const hit=cones.filter(([cx,cz])=>Math.hypot(cx-x,cz-z)<=coneRadius+.00001)
        expect(hit).toHaveLength(1)
        if(title==='Obstacle row') expect(hit[0]).toEqual([0,0])
        else {
          const gate=course.avoidance.gates[title.startsWith(back)?1:0]
          expect(hit[0]).toEqual([gate.x+(title.includes('left')?-1:1)*course.avoidance.gateWidth/2,gate.z])
        }
      } else if(contact==='edge') {
        const {x,z}=finding.point!
        expect(Math.max(Math.abs(x)-course.width/2,Math.abs(z)-course.avoidance.length/2)).toBeGreaterThanOrEqual(0)
      } else expect(finding.point).toBeUndefined()
      const report=assess(state)
      checkFinding(state,tick,{title:report.events[0].title,tip:report.events[0].tip,area:'Ajoneuvon käsittely',
        section:'Harjoitusradan tavoite',severity:contact?'vakava virhe':'virhe'},contact?2:3)
      for(const language of ['fi','sv','en'] as const) {
        const translated=translateSavedAssessment(report,state,language)
        expect(translated.events).toEqual(assess(state,language).events)
        const event=translated.events[0]
        const replay=avoidanceGuide(frames,language,record.inputs)!
        expect(replay.timeline.at(-1)).toMatchObject({tick,key:contact?'contact':'miss',label:event.title,view:'above'})
        expect(replay.timeline.some(m=>m.key==='finish')).toBe(false)
        expect(replay.describe(state)).toMatchObject({label:event.title,message:event.tip})
        const picker=handlingReplay(state,frames,record.inputs,[],language)
        expect(picker.labels.get(tick)).toContain(event.title)
        expect(picker.overhead.has(tick)).toBe(true)
      }
    }
  })

it('tracks the first gate when the rear catches its right cone after the centre passed',()=>{
  const bad=drive('avoidanceDry',24,40)
  expect(bad.state.gatesPassed).toBe(1)
  const guide=avoidanceGuide(replayDrive(bad),'en',bad.record.inputs)!
  expect(guide.timeline.map(m=>m.key)).toEqual(['steer','centre-1','contact'])
  expect(steeringFinding(bad.state,'en')).toMatchObject({gate:0,title:bypass+'right cone · Cone contact'})
  expect(guide.describe(bad.state).message).toContain('rear of the car')
})

it('translates known generic reports and keeps custom advice intact',()=>{
  const fi=assessmentText.fi
  for(const {state} of [drive('avoidanceDry',0),drive('avoidanceIce',400),drive('avoidanceSnow',14)]) {
    const report=assess(state)
    const title=state.contact==='edge'?fi.edgeRule:state.contact?fi.coneRule:fi.gateRule
    const event={...report.events[0],title,tip:state.contact?fi.contactTip:fi.gateTip}
    for(const language of ['en','sv'] as const) {
      expect(translateSavedAssessment({...report,events:[event]},state,language).events).toEqual(assess(state,language).events)
      const custom={...event,tip:'Custom feedback'}
      expect(translateSavedAssessment({...report,events:[custom]},state,language).events).toEqual([custom])
    }
  }
})
