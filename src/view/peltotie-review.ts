import type { LessonLanguage } from '../content/lesson-translations'
import { peltotieText } from '../content/peltotie-text'
import { ruralReview } from '../content/rural-feedback'
import { secondCarText } from '../content/second-car-text'
import { overtaking, secondCarId, type OvertakingState } from '../sim/overtaking'
import type { Session } from '../sim/replay'
import { HZ } from '../sim/vehicle'
import { turnLabels } from './kallio-replay'

export function peltotieFeedback(s:OvertakingState,language:LessonLanguage) {
  const copy=peltotieText[language], road=ruralReview[language]
  const clean=s.outcome==='finished' && !s.events.length
  const metres=(m:number)=>m.toLocaleString(language,{maximumFractionDigits:1})
  const gap=s.gapAtBrake===undefined ? '' : copy.gap(metres(s.gapAtBrake))
  const d=s.distraction
  if (d?.kind==='fatigue') return {
    title:clean ? copy.rested : copy.attentionTitle,
    body:s.outcome==='finished' ? copy.parked : s.outcome==='danger' ? copy.droveOn : copy.incomplete,
    tip:copy.restTip, source:'Tieliikennelaki 729/2018, 17 ja 48 §',
  }
  if (d) {
    const time=(d.awayTicks/HZ).toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})+' s'
    return {
      title:clean ? copy.focused : copy.attentionTitle,
      body:d.engagedAt!==null ? copy.away(time,metres(d.awayMetres)) : s.tick<d.cueTick ? copy.early : copy.unread[d.kind],
      tip:gap, source:'Tieliikennelaki 729/2018, '+(d.kind==='phone'?'98 §':'3 §'),
    }
  }
  if (s.hardBrake) return {
    title:clean ? copy.brakeSuccess : copy.brakeTitle,
    body:clean ? copy.brakeClear : s.outcome==='collision' ? copy.collision : copy.brakeReview,
    tip:gap, source:overtaking.source,
  }
  if(s.scenarioId===secondCarId) {
    const choice=secondCarText[language]
    return {
      title:clean ? (s.passed ? road.passSuccess : choice.success) : road.passHeading,
      body:clean ? (s.passed ? road.passClear : choice.stayed) : s.outcome==='timeout' ? road.timeout : road.passReview,
      tip:s.oncoming.some(car=>car.z<s.z) ? choice.interrupted : choice.tip,source:overtaking.source,
    }
  }
  return {
    title:clean ? (s.solid ? road.meetSuccess : road.passSuccess) : road.passHeading,
    body:clean ? (s.solid ? road.meetClear : road.passClear)
      : !s.solid && !s.events.length && !s.passed ? road.noPass
      : s.outcome==='timeout' ? road.timeout : road.passReview,
    tip:'', source:overtaking.source,
  }
}

export function peltotieReplay(end:OvertakingState,frames:readonly Session[],checks:readonly {tick:number,label:string}[],language:LessonLanguage) {
  const copy=peltotieText[language], d=end.distraction
  const choice=end.scenarioId===secondCarId ? secondCarText[language] : undefined
  const labels=new Map<number,string>()
  function add(tick:number|null,label:string) {
    if (tick===null || tick>end.tick) return
    const existing=labels.get(tick)
    labels.set(tick,existing ? existing+' · '+label : label)
  }
  // Looking at the phone or invitation also changes gaze in the same recorded frame.
  for (const {tick,label} of checks) add(tick,label)
  if (d) {
    add(d.cueTick,copy.cue[d.kind])
    add(d.deferredAt,copy.deferred)
    add(d.engagedAt,d.kind==='phone' ? copy.phone : copy.passenger)
    add(d.returnedAt,copy.returned)
    add(d.enteredAt,copy.restArea)
    if (d.kind==='fatigue' && end.outcome==='finished') add(end.tick,copy.stopped)
  }
  if (end.hardBrake) {
    add(end.hardBrake.startTick,copy.leadBrake)
    add(end.hardBrake.releaseTick,copy.leadMoves)
  }
  for (let i=1;i<frames.length;i++) {
    const before=frames[i-1],frame=frames[i]
    if (before.world!=='overtaking' || frame.world!=='overtaking') continue
    if (frame.signal!==before.signal) add(frame.tick,turnLabels[language].signal[frame.signal])
    // Cars that leave the map behind the driver drop out of the traffic array.
    const ahead=frame.oncoming.filter(a=>a.z<frame.z).length
    if (ahead < before.oncoming.filter(a=>a.z<before.z).length) {
      add(frame.tick,choice ? (ahead ? choice.first : choice.second) : copy.meeting)
    }
    if(choice && frame.oncoming.at(-1)?.braking && !before.oncoming.at(-1)?.braking)
      add(frame.tick,choice.braking)
    if (frame.brake>0 && before.brake===0) add(frame.tick,copy.ownBrake)
    if (frame.phase!==before.phase && frame.phase!=='home') add(frame.tick,copy[frame.phase])
    if (frame.passed && !before.passed) add(frame.tick,copy.passed)
  }
  const heading=d ? copy.attentionChecks : end.hardBrake ? copy.brakeChecks : end.solid ? copy.meetingChecks : copy.checks
  return {heading,labels:new Map([...labels].sort(([a],[b])=>a-b))}
}
