import {beforeAll,expect,it} from 'vitest'
import {assessmentText} from '../src/content/assessment-translations'
import {examVerdict,finishExamStage} from '../src/learning/exam'
import {prepareCollisions,roadUserContact} from '../src/sim/collisions'
import {ruralAutopilot} from '../src/sim/rural-autopilot'
import {newRecording,startRecording} from '../src/sim/replay'
import {ruralRoad,ruralTour,ruralTraffic,stepRuralTour,type RuralTourState} from '../src/sim/rural-tour'
import {bodyPoint,neutral} from '../src/sim/vehicle'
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
