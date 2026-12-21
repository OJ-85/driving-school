import type { LessonLanguage } from '../content/lesson-translations'
import { peltotieText } from '../content/peltotie-text'
import { ruralReview } from '../content/rural-feedback'
import { secondCarText } from '../content/second-car-text'
import { offerTicks, readingTicks } from '../sim/distraction'
import { crossesRestEdge, overtaking, secondCarId, type OvertakingState } from '../sim/overtaking'
import type { Session } from '../sim/replay'
import { HZ, type Input } from '../sim/vehicle'
import { startedBraking } from './replay-brake'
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

type Observation={tick:number,label:string}

export function peltotieReplay(end:OvertakingState,moments:readonly Observation[],checks:readonly Observation[],language:LessonLanguage) {
  const copy=peltotieText[language]
  const labels=new Map<number,string>()
  // A glance and a traffic event can share a frame. Keep both captions.
  for(const {tick,label} of [...checks,...moments]) {
    const existing=labels.get(tick)
    labels.set(tick,existing ? existing+' · '+label : label)
  }
  const heading=end.distraction ? copy.attentionChecks : end.hardBrake ? copy.brakeChecks : end.solid ? copy.meetingChecks : copy.checks
  return {heading,labels:new Map([...labels].sort(([a],[b])=>a-b))}
}

export function peltotieMoments(end:OvertakingState,frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const copy=peltotieText[language], d=end.distraction
  const choice=end.scenarioId===secondCarId ? secondCarText[language] : undefined
  const moments:(Observation & {key:string})[]=[]
  function add(tick:number|null,key:string,label:string) {
    if(tick!==null && tick<=end.tick) moments.push({tick,key,label})
  }
  if (d) {
    add(d.cueTick,'cue',copy.cue[d.kind])
    add(d.deferredAt,'deferred',copy.deferred)
    add(d.engagedAt,'engaged',d.kind==='phone' ? copy.phone : copy.passenger)
    if (d.kind!=='fatigue' && d.deferredAt===null && d.engagedAt===null)
      add(d.cueTick+offerTicks,'ignored',copy.ignored)
    // At the four-second boundary an explicit return still belongs to the learner.
    const automatic=d.returnedAt!==null && d.engagedAt!==null && d.returnedAt-d.engagedAt===readingTicks &&
      inputs[d.returnedAt-1]?.attention!=='return'
    add(d.returnedAt,'returned',automatic ? copy.expired : copy.returned)
    add(d.enteredAt,'rest-area',copy.restArea)
    if (d.kind==='fatigue' && end.outcome==='finished') add(end.tick,'parked',copy.stopped)
  }
  if (end.hardBrake) {
    add(end.hardBrake.startTick,'lead-brake',copy.leadBrake)
    add(end.hardBrake.releaseTick,'lead-moves',copy.leadMoves)
  }
  let meetings=0
  for (let i=1;i<frames.length;i++) {
    const before=frames[i-1],frame=frames[i]
    if (before.world!=='overtaking' || frame.world!=='overtaking' || frame.tick===before.tick) continue
    if (frame.signal!==before.signal) add(frame.tick,'signal-'+frame.tick,turnLabels[language].signal[frame.signal])
    if (d?.kind==='fatigue' && crossesRestEdge(before.x,frame)) add(frame.tick,'rest-edge-'+frame.tick,copy.edge)
    // Cars that leave the map behind the driver drop out of the traffic array.
    const ahead=frame.oncoming.filter(a=>a.z<frame.z).length
    if (ahead < before.oncoming.filter(a=>a.z<before.z).length) {
      add(frame.tick,'alongside-'+(++meetings),choice ? (ahead ? choice.first : choice.second) : copy.meeting)
    }
    if(choice && frame.oncoming.at(-1)?.braking && !before.oncoming.at(-1)?.braking)
      add(frame.tick,'second-brake',choice.braking)
    if (startedBraking(inputs,frame.tick)) add(frame.tick,'brake-'+frame.tick,copy.ownBrake)
    if (frame.phase!==before.phase && frame.phase!=='home') add(frame.tick,frame.phase,copy[frame.phase])
    if (frame.passed && !before.passed) add(frame.tick,'passed',copy.passed)
  }
  return moments.sort((a,b)=>a.tick-b.tick)
}
