import { reverseFinding } from '../content/assessment-translations'
import { cabinLabels, visibilityText } from '../content/cockpit-language'
import { examRoadText } from '../content/exam-road-text'
import { handlingText, reverseCornerText } from '../content/handling-text'
import { steeringFinding } from '../content/steering-feedback'
import { brakeMoments } from './braking-coaching'
import { startedBraking } from './replay-brake'
import { threePointText } from '../content/three-point-text'
import { turnLabels } from './kallio-replay'
import { inspectionText } from '../content/inspection-language'
import { assistIndicators, isRiskCourse, riskCourseText } from '../content/risk-course-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { reverseChecksExpired, type PracticeState } from '../sim/practice'
import type { Session } from '../sim/replay'
import type { Input } from '../sim/vehicle'
import { exitConfig, exitCyclistZ } from '../sim/vehicle-exit'

export function handlingReplay(end:PracticeState, frames:readonly Session[], inputs:readonly Input[], checks:{tick:number,label:string}[], language:LessonLanguage) {
  const copy=handlingText[language], cabin=cabinLabels[language]
  const risk=riskCourseText[language]
  const course=isRiskCourse(end.drill)
  const labels=new Map<number,string>()
  const overhead=new Set<number>()
  function add(tick:number,label:string) {
    const previous=labels.get(tick)
    labels.set(tick,previous ? previous+' · '+label : label)
  }
  // Existing observations include gaze, switches and door events. Keep one option per frame.
  for (const {tick,label} of checks) add(tick,label)
  // Keep the first intervention selectable even if the assist cycles on and off.
  if (end.assists) for (const key of assistIndicators) {
    const first=frames.find(f=>f.world==='course' && f.assists?.[key])
    if (first) add(first.tick,risk.activity[key])
  }
  for (let i=1;i<frames.length;i++) {
    const before=frames[i-1],frame=frames[i]
    if (frame.world!=='course' || before.world!=='course') continue
    const {tick,exit}=frame
    if (frame.drill==='inspection') {
      const current=frame.cabin,prior=before.cabin
      if (current.door && !prior.door) add(tick,cabin.closed)
      if (current.belt && !prior.belt) add(tick,cabin.fastened)
      if (current.seat && current.seat!==prior.seat) {
        add(tick,cabin.seat+' · '+cabin[current.seat])
        if (prior.mirrors.length) add(tick,copy.reset)
      }
      if (current.mirrors.length===3 && prior.mirrors.length<3) add(tick,cabin.complete)
      if (frame.outcome==='finished' || frame.outcome==='danger') add(tick,copy.finished)
    } else if (exit && before.exit) {
      if (exit.engineOff && !before.exit.engineOff) add(tick,copy.off)
      const clear=exitConfig.cyclist.clearAt
      if (exitCyclistZ(before.exit,before.tick)>=clear && exitCyclistZ(exit,tick)<clear) add(tick,copy.passed)
    } else {
      if (before.gear!==frame.gear) add(tick,copy.gear(frame.gear))
      // The simulated pedal decays gradually after release. Timestamp the recorded press.
      const brake=before.speed!==0 && startedBraking(inputs,i)
      if (brake) add(tick,copy.braking)
      if (frame.drill==='stop' && (brake || frame.contact || frame.outcome==='finished' ||
        (before.speed!==0 && frame.speed===0))) overhead.add(tick)
      if (frame.turn && before.turn) {
        const labels=threePointText[language]
        if (before.signal!==frame.signal) add(tick,turnLabels[language].signal[frame.signal])
        if (!before.turn.started && frame.turn.started) add(tick,labels.legs[frame.turn.leg])
        if (before.turn.leg!==frame.turn.leg) {
          add(tick,frame.turn.leg==='back'?labels.firstStop:labels.backStop)
          overhead.add(tick)
        } else if (frame.speed===0 && before.speed!==0) add(tick,frame.outcome==='finished'?copy.target:copy.stop)
        if (frame.turn.leg==='last' && before.heading > -Math.PI+0.20 && frame.heading <= -Math.PI+0.20) {
          add(tick,labels.aligned)
          overhead.add(tick)
        }
        if (frame.outcome!=='driving') overhead.add(tick)
        continue
      }
      if (before.speed===0 && frame.speed>0) add(tick,copy.forward)
      if (reverseChecksExpired(before,frame)) add(tick,copy.repeatChecks)
      if (before.speed>=0 && frame.speed<0) {
        add(tick,copy.reverse)
        if (tick===frame.uncheckedReverseTick) {
          add(tick,frame.sawMirror || frame.sawShoulder ? reverseFinding(frame,language) : copy.bothMissed)
        }
      }
      if (frame.gatesPassed>before.gatesPassed) add(tick,copy.gate(frame.gatesPassed))
      if (frame.drill==='steering' && (frame.gatesPassed>before.gatesPassed || frame.outcome!=='driving')) {
        overhead.add(tick)
        const fault=steeringFinding(frame,language)
        if(fault) add(tick,fault.title)
      }
      if (frame.variant==='reverseCorner') {
        const halfway=frame.gatesPassed===1 && before.heading > -Math.PI/4 && frame.heading <= -Math.PI/4
        if (halfway) add(tick,reverseCornerText[language].halfway)
        if (halfway || frame.gatesPassed>before.gatesPassed || (!before.reverseEntry && frame.reverseEntry) ||
          frame.outcome!=='driving') overhead.add(tick)
      }
      if (course) {
        const corner=frame.cornerRun
        if (frame.avoidanceStart?.tick===tick) add(tick,risk.steer)
        if (corner?.entry?.tick===tick) add(tick,risk.entry)
        if (corner?.ruts?.firstChange===tick) add(tick,risk.contact)
        if (corner?.entry && before.x<0 && frame.x>=0) add(tick,risk.straight)
        if (frame.speed===0 && before.speed!==0) add(tick,copy.stop)
        if (corner && frame.outcome==='finished') add(tick,risk.finish)
        continue
      }
      if (!before.reverseEntry && frame.reverseEntry) add(tick,copy.blue)
      if (frame.drill==='stop' && before.speed===0 && frame.outcome==='finished') add(tick,copy.target)
      if (before.phase==='forward' && frame.phase==='reverse') add(tick,copy.yellow)
      else if (frame.speed===0 && before.speed!==0) {
        add(tick,frame.outcome==='finished' && frame.phase==='forward' ? copy.target : copy.stop)
      }
    }
  }
  if (end.braking?.startTick != null) brakeMoments(inputs,end.braking.startTick,language,add)
  const heading=end.rain ? visibilityText[language].wiperLog : end.assists ? risk.interventions : course ? risk.moments :
    end.exit ? examRoadText[language].exitChecks : end.cabin.technical ? inspectionText[language].observations :
    end.drill==='inspection' ? copy.inspection : copy.controls
  return {heading,overhead,labels:new Map([...labels].sort(([a],[b])=>a-b))}
}

export function handlingMoment(frame:PracticeState,language:LessonLanguage,label?:string) {
  if (frame.exit || frame.drill==='inspection') return label ?? ''
  const speed=(Math.abs(frame.speed)*3.6).toLocaleString(language,{maximumFractionDigits:1})
  const parts=[frame.gear,speed+' km/h']
  if (label) parts.push(label)
  if (frame.assists) for (const key of assistIndicators) {
    const activity=riskCourseText[language].activity[key]
    if (frame.assists[key] && !label?.includes(activity)) parts.push(activity)
  }
  return parts.join(' · ')
}
