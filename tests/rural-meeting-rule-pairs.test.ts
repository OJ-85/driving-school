import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {ruralGuideText} from '../src/content/rural-guide-text'
import {eventsFor} from '../src/learning/assessment'
import {examVerdict,finishExamStage} from '../src/learning/exam'
import {prepareCollisions,roadUserContact} from '../src/sim/collisions'
import {ruralAutopilot} from '../src/sim/rural-autopilot'
import {newRecording,startRecording} from '../src/sim/replay'
import {ruralRoad,ruralTour,ruralTraffic,startRuralTour,stepRuralTour,type RuralTourState} from '../src/sim/rural-tour'
import {bodyPoint,neutral} from '../src/sim/vehicle'
import {ruralExamGuide} from '../src/view/rural-exam-guide'
import {ruralTourReplay} from '../src/view/rural-tour-review'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)

// Accelerate and follow the same lane as the exam's skip control. A single
// frame difference in the start of steering changes the outcome. Both tests
// meet traffic before the centre of the learner's car crosses the line.
function drive(generated:boolean,start=Infinity) {
  const scenario=generated ? ruralTour.scenarios.generated : ruralTour.scenarios.standard
  const record=newRecording(85,scenario.id)
  let state=startRecording(record) as RuralTourState
  while(state.outcome==='driving') {
    const input={...neutral,...ruralAutopilot(state)}
    if(state.tick>=start) input.steer=-1
    record.inputs.push(input)
    state=stepRuralTour(state,input)
  }
  return {state,record}
}

function encounter(frame:RuralTourState) {
  const [car]=ruralTraffic(frame,65)
  const road=ruralRoad(frame).pose(frame.distance)
  const offset=(point:{x:number,z:number})=>
    (point.x-road.x)*Math.cos(road.heading)+(point.z-road.z)*Math.sin(road.heading)
  const front=bodyPoint(frame,-.9,-2.2)
  const closing=car.speed+frame.speed*Math.cos(frame.heading-road.heading)
  return {
    contact:roadUserContact(frame,car.x,car.z,'car',2,car.heading),
    centre:offset(frame),corner:offset(front),heading:road.heading,
    time:(car.at-frame.distance-4.4)/closing,
  }
}

for(const [route,generated,turn] of [
  ['first straight',false,237],['generated bend',true,2256],
] as const) {
  it('distinguishes a blocked path from contact one frame later on the '+route,()=>{
    const clean=drive(generated)
    expect(clean.state.distance).toBeGreaterThanOrEqual(ruralRoad(clean.state).finishDistance)
    expect(examVerdict([finishExamStage(clean.state,clean.record)],'full')).toMatchObject({complete:false,reason:null})
    for(const [rule,delay] of [['conflict',0],['contact',1]] as const) {
      const bad=drive(generated,turn+delay)
      const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,bad,rule,ruralTour.rules[rule],1)
      for(const language of ['fi','sv','en'] as const) {
        const guide=ruralExamGuide(faultFrames,language,bad.record.inputs)!
        const [event]=eventsFor(bad.state,language)
        const detail=guide.describe(bad.state)
        expect(guide.timeline.at(-1)).toMatchObject({label:event.title,tick:event.tick})
        expect(detail.message).toBe(event.tip)
        expect(detail.reading).toContain(ruralGuideText[language].across)
        expect(detail.reading).toContain(rule==='contact' ? ruralGuideText[language].beside : ruralGuideText[language].approaching)
        expect(guide.observations.every(m=>m.tick<=event.tick)).toBe(true)
      }
      if(!delay) {
        const guide=ruralExamGuide(cleanFrames,'en',clean.record.inputs)!
        const {sections}=ruralRoad(clean.state)
        expect(guide.timeline.filter(m=>m.key.startsWith('section-'))).toHaveLength(sections.length-1)
        const meetings=guide.observations.filter(m=>m.key.startsWith('meeting-'))
        expect(meetings.length).toBeGreaterThan(80)
        expect(guide.timeline.filter(m=>m.key.startsWith('meeting-'))).toHaveLength(sections.length)
        // Check the signs and every encounter independently, including clock
        // changes when a car moves from the village back onto the open road.
        const actual:number[]=[]
        for(const f of cleanFrames) {
          const [car]=ruralTraffic(f,1)
          if(car && car.at<=f.distance && (!actual.length || f.tick-actual.at(-1)!>10)) actual.push(f.tick)
        }
        expect(meetings.map(m=>m.tick)).toEqual(actual)
        for(const {tick} of meetings) expect(guide.describe(cleanFrames[tick]).reading).toContain('Cars alongside')
        for(const [i,section] of sections.entries()) {
          if(!i) continue
          const {tick}=guide.timeline.find(m=>m.key==='section-'+i)!
          expect(guide.describe(cleanFrames[tick-1]).reading).toContain(sections[i-1].limit+' km/h')
          expect(guide.describe(cleanFrames[tick]).reading).toContain(section.name+' · ')
          expect(guide.describe(cleanFrames[tick]).reading).toContain(section.limit+' km/h')
        }
      }
      expect(faultFrames[turn+delay]).toEqual(cleanFrames[turn+delay])
      expect(feedback.tick).toBe(bad.state.tick)
      const previous=encounter(faultFrames[feedback.tick-1])
      const at=encounter(faultFrames[feedback.tick])
      const rightEdge=-ruralTour.map.width/4+.9
      expect(previous.contact).toBe(false)
      expect(previous.corner).toBeGreaterThanOrEqual(rightEdge)
      expect(at.corner).toBeLessThan(rightEdge)
      expect(at.centre).toBeGreaterThan(0)
      if(generated) expect(Math.abs(at.heading)).toBeGreaterThan(.2)
      else expect(at.heading).toBe(0)
      if(rule==='conflict') {
        expect(at.contact).toBe(false)
        expect(at.time).toBeGreaterThanOrEqual(0)
        expect(at.time).toBeLessThan(1.6)
        expect(bad.state.outcome).toBe('danger')
      } else {
        expect(at.contact).toBe(true)
        expect(bad.state.outcome).toBe('collision')
      }
      const stage=finishExamStage(bad.state,bad.record)
      expect(examVerdict([stage],'full')).toMatchObject({
        complete:true,reason:rule==='contact' ? assessmentText.fi.interruption : assessmentText.fi.danger,
      })
    }
  },30000)
}

it('waits for the actual front of an angled car and keeps a simultaneous gaze check',()=>{
  const start=startRuralTour(85)
  const {sections,pose}=ruralRoad(start)
  const {at,name,limit}=sections[1]
  const approaching={...start,...pose(at-2.18),distance:at-2.18,tick:1}
  approaching.heading+=.2
  const end={...approaching,tick:2,distance:at-2.1}
  const frames=[start,approaching,end]
  const guide=ruralExamGuide(frames,'en',[neutral,neutral])!
  const marker=guide.observations.find(m=>m.key==='section-1')!
  expect(marker.tick).toBe(2)
  const {labels}=ruralTourReplay(end,frames,[{tick:2,label:'mirror'}],'en',guide.observations)
  expect(labels.get(2)).toContain('mirror · '+name+' · '+limit+' km/h')
  expect(guide.describe(approaching).reading).toContain('Next sign · '+limit+' km/h · 1 m')
})
