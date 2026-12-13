import { cabinLabels } from '../content/cockpit-language'
import { examRoadText } from '../content/exam-road-text'
import { handlingText } from '../content/handling-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { PracticeState } from '../sim/practice'
import type { Session } from '../sim/replay'
import type { Input } from '../sim/vehicle'
import { exitConfig, exitCyclistZ } from '../sim/vehicle-exit'

export function handlingReplay(end:PracticeState, frames:readonly Session[], inputs:readonly Input[], checks:{tick:number,label:string}[], language:LessonLanguage) {
  const copy=handlingText[language], cabin=cabinLabels[language]
  const labels=new Map<number,string>()
  function add(tick:number,label:string) {
    const previous=labels.get(tick)
    labels.set(tick,previous ? previous+' · '+label : label)
  }
  // Existing observations include gaze, switches and door events. Keep one option per frame.
  for (const {tick,label} of checks) add(tick,label)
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
      if (frame.outcome==='finished') add(tick,copy.finished)
    } else if (exit && before.exit) {
      if (exit.engineOff && !before.exit.engineOff) add(tick,copy.off)
      const clear=exitConfig.cyclist.clearAt
      if (exitCyclistZ(before.exit,before.tick)>=clear && exitCyclistZ(exit,tick)<clear) add(tick,copy.passed)
    } else {
      if (before.gear!==frame.gear) add(tick,copy.gear(frame.gear))
      if (before.speed===0 && frame.speed>0) add(tick,copy.forward)
      if (before.speed>=0 && frame.speed<0) add(tick,copy.reverse)
      // The simulated pedal decays gradually after release. Timestamp the recorded press.
      if (before.speed!==0 && inputs[i-1]?.brake && !inputs[i-2]?.brake) add(tick,copy.braking)
      if (frame.gatesPassed>before.gatesPassed) add(tick,copy.gate(frame.gatesPassed))
      if (!before.reverseEntry && frame.reverseEntry) add(tick,copy.blue)
      if (before.phase==='forward' && frame.phase==='reverse') add(tick,copy.yellow)
      else if (frame.speed===0 && before.speed!==0) {
        add(tick,frame.outcome==='finished' && frame.phase==='forward' ? copy.target : copy.stop)
      }
    }
  }
  const heading=end.exit ? examRoadText[language].exitChecks : end.drill==='inspection' ? copy.inspection : copy.controls
  return {heading,labels:new Map([...labels].sort(([a],[b])=>a-b))}
}

export function handlingMoment(frame:PracticeState,language:LessonLanguage,label?:string) {
  if (frame.exit || frame.drill==='inspection') return label ?? ''
  const speed=(Math.abs(frame.speed)*3.6).toLocaleString(language,{maximumFractionDigits:1})
  return frame.gear+' · '+speed+' km/h'+(label ? ' · '+label : '')
}
