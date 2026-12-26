import type { LessonLanguage } from '../content/lesson-translations'
import { examRoadText } from '../content/exam-road-text'
import { residentialCueText } from '../content/residential-cue-text'
import { ruralCueText } from '../content/rural-cue-text'
import type { InstructorCue } from '../learning/instructor'
import { routeVoiceCue, type VoiceCue } from '../sim/exam-route'
import { freeNavigation, freeNavigationCaption } from '../sim/free-driving'
import type { Session } from '../sim/replay'
import { roundaboutNavigation, type RoundaboutVoice } from '../sim/roundabout-navigation'
import { ruralTour, ruralVoiceCue } from '../sim/rural-tour'
import { HZ } from '../sim/vehicle'
import { kallioNavigationPhase, plannedNavigation, type KallioState } from '../sim/kallio'
import { stationFront, stationPhase, type KamppiState } from '../sim/kamppi'
import { queueText, stationChangeText, stationFinish, stationFork, stationLights, stationText, stationWalkText } from '../content/kamppi-station'
import { changeReady } from '../sim/kamppi-lane-change'
import { crossingPhase, walkingOnRoad, type StationPedestrian } from '../sim/kamppi-crossings'
import { nearestAhead } from '../sim/kamppi-traffic'
import { pedestrianRadius } from '../sim/collisions'
import { cityFront, cityLead, cityPhase, cityPriority, crossingOf, onCrossing, type CityDriveState } from '../sim/city-drive'
import { cityDriveText, cityRoute, cityTraffic, streetIn } from '../content/city-drives'
import { laneAt } from '../content/city-route'
import { cityCueText } from '../content/city-cue-text'
import { arrivalText, kallioMeetingText, recordedKallioRoute, plannedText, speedCue, streetName, turnPositionText } from '../content/kallio-route-drive'
import { residentialRule } from '../content/residential-feedback'
import narrowStreet from '../content/narrow-street.json'
import { positioningDistance } from '../sim/kallio-turn-position'
import { turnBanCueDistance, turnBanText } from '../content/kallio-turn-ban'
import { signName } from '../content/sign-name'
import { cyclistPathEnd } from '../sim/kallio-cyclist'
import type turnVoice from '../content/kallio-turn-voice.json'
import { kallioText, stopZone } from '../content/kallio-approach'
import { kallioCyclistText, kallioYieldText } from '../content/kallio-crossings'
import finnishKallioVoice from '../content/kallio-voice.json'

type Recording = VoiceCue | RoundaboutVoice | `rural-tour/${keyof typeof ruralTour.voice}` | `signposted/${string}` | `free-driving/${string}` | `instructor/${InstructorCue}` | `kallio/${keyof typeof finnishKallioVoice | keyof typeof turnVoice}`

const kallioVoice = {
  fi:finnishKallioVoice,
  sv:{'church-yield':kallioYieldText.sv.cue,'church-approach':'Följ Östra Prästgatan till kyrkan. Håll dig i höger körfält.','church-bay':'Sakta ner och kör helt in i den gröna rutan.','church-stop':'Stanna bilen här.'},
  en:{'church-yield':kallioYieldText.en.cue,'church-approach':'Follow Itäinen Papinkatu to the church. Stay in the right lane.','church-bay':'Slow down and pull fully into the green bay.','church-stop':'Stop the car here.'},
}

export interface DrivingSpeech {
  recording: Recording
  text: string
  approach?: number
}

function plannedInstruction(state:KallioState,language:LessonLanguage) {
  const {action,road,metres,approach}=plannedNavigation(state)
  const t=plannedText[language]
  if (action==='yield') return {recording:'kallio/church-yield' as const,text:kallioVoice[language]['church-yield'],metres,approach}
  const cue=action==='stop' ? 'church-stop' : action==='bay' ? 'church-bay' : action
  const text=action==='through' ? arrivalText[language].through : action==='bay' || action==='stop' ? t[action] : t[action]+' · '+streetName(road,language)
  return {recording:`kallio/${cue}` as const,text,metres,approach}
}
export function kallioDrivingHint(state:KallioState,language:LessonLanguage) {
  if (state.route) {
    const t=plannedText[language]
    if (state.events.some(e=>e.rule==='turnBan')) return turnBanText[language].title
    if (state.events.some(e=>e.rule==='carContact')) return residentialRule('narrow','oncoming',narrowStreet.rules.oncoming,language).title
    if (state.events.some(e=>e.rule==='cycleContact')) return kallioCyclistText[language].contact
    if (state.events.some(e=>e.rule==='contact')) return kallioYieldText[language].contact
    if (state.outcome!=='driving') return state.outcome==='finished' ? t.finish : state.outcome==='collision' ? t.kerb : t.miss
    const {text,metres,recording}=plannedInstruction(state,language)
    let navigation=text+(metres ? ' · '+metres+' m' : '')
    if (state.enforceTurnBans) {
      const upcoming=recordedKallioRoute(state).turnBans.find(b=>b.at>=state.along && b.at-state.along<=turnBanCueDistance)
      if (upcoming) navigation+=' · '+upcoming.ban.code+' · '+signName(upcoming.ban.code,language)
    }
    if (state.turnPosition && metres>=positioningDistance && (recording==='kallio/left' || recording==='kallio/right')) {
      navigation+=' · '+turnPositionText[language][recording==='kallio/left' ? 'left' : 'right']
    }
    if (state.speedLimit!==undefined && state.fastTicks>=HZ) navigation+=' · '+speedCue(state.speedLimit,language)
    if (state.opposingTicks===HZ) {
      navigation+=' · '+{fi:'Palaa turvallisesti oikealle.',sv:'Återgå till höger sida när det är säkert.',en:'Move back to the right when safe.'}[language]
    }
    if (state.oncoming && state.oncoming.at>=state.along && state.oncoming.at-state.along<=45) {
      const {braking,speed}=state.oncoming
      navigation+=' · '+kallioMeetingText[language][!braking ? 'approach' : speed>0 ? 'braking' : 'waiting']
    }
    if (state.cyclist && state.cyclist.at<cyclistPathEnd) {
      const remaining=recordedKallioRoute(state).cyclingSite!.at-state.along
      if (remaining>=-2 && remaining<=28)
        return navigation+' · '+kallioCyclistText[language][state.cyclist.committed ? 'crossing' : 'approach']
    }
    return navigation
  }
  const phase = kallioNavigationPhase(state), t = kallioText[language]
  if (state.events.some(e=>e.rule==='contact')) return kallioYieldText[language].contact
  if (phase==='church-yield') return kallioVoice[language][phase]
  if (!phase) return state.outcome==='finished' ? t.finish : state.outcome==='collision' ? t.kerb : t.miss
  const remaining = Math.round(stopZone.start-state.along)
  const toBay = {fi:'Ruutuun',sv:'Till rutan',en:'To the bay'}[language]
  return kallioVoice[language][phase]+(remaining>0 ? ' · '+toBay+' '+remaining+' m' : '')
}

export function stationCrossing(index:number,tick:number,language:LessonLanguage,pedestrians?:KamppiState['pedestrians']) {
  const label={fi:'Pysäytysviiva',sv:'Stopplinje',en:'Stop line'}[language]
  return label+' '+(index+1)+' · '+cityCueText[language].lights[stationPhase(index,tick,pedestrians)]
}

export function crossingMoment(actor:StationPedestrian,prev:StationPedestrian,tick:number,language:LessonLanguage) {
  const t=stationWalkText[language]
  if (actor.walker.started && !prev.walker.started) return actor.site.fromLeft ? t.left : t.right
  if (actor.walker.blocked && !prev.walker.blocked) return t.blocked
  if (walkingOnRoad(prev) && !walkingOnRoad(actor)) return t.clear
  const phase=crossingPhase(actor,tick),before=crossingPhase(prev,tick-1)
  if (phase.vehicle==='green' && before.vehicle!=='green' && walkingOnRoad(actor)) return t.green
  if (phase.walk!==before.walk && actor.walker.x>0) return phase.walk ? t.walk : t.wait
}

export function activeCrossing(s:KamppiState) {
  return s.pedestrians?.find(p=>p.calledAt!==undefined && p.walker.x> -p.site.halfWidth-pedestrianRadius && p.site.at>=s.along-2.2)
}
export function passedOnRight(s:KamppiState) {
  return !!s.traffic && s.traffic[0].at-s.along>=4.4
}

function changeCue(s:KamppiState,language:LessonLanguage) {
  if (!s.change || s.change.phase==='settled') return
  const copy=stationChangeText[language]
  if (!passedOnRight(s)) return {recording:'instructor/lane-change-rear' as const,text:copy.wait}
  if (s.change.phase==='changing') return {text:copy.changing}
  const ready=changeReady(s.change,s.tick,s.signal,s.signalSince)
  if (!ready.mirror) return {recording:'instructor/lane-change-mirror' as const,text:copy.check}
  if (!ready.shoulder) return {recording:'instructor/lane-change-shoulder' as const,text:copy.check}
  if (!ready.signal) return {recording:'instructor/lane-change-signal' as const,text:copy.check}
  return {text:copy.move}
}

export function stationHint(s:KamppiState,language:LessonLanguage) {
  const t=stationText[language]
  const queue=queueText[language]
  if (s.outcome==='collision' && s.events.some(e=>e.rule==='pedestrianContact')) return kallioYieldText[language].contact
  if (s.outcome==='collision' && s.events.some(e=>e.rule==='contact')) return queue.contact
  if (s.outcome!=='driving') return s.outcome==='finished' ? t.finish : s.outcome==='collision' ? t.kerb :
    s.events.some(e=>e.rule==='lane') ? t.lane : t.miss
  const light=stationLights[s.nextLight]
  const cue=changeCue(s,language)?.text ?? (s.passedFork ? arrivalText[language].through : stationFork-s.along<=48 ? t.fork+' · '+t.station : t.follow)
  const distance=light ? light.at-stationFront(s) : stationFinish-s.along
  const actor=activeCrossing(s)
  if (actor) {
    const phase=crossingPhase(actor,s.tick),copy=stationWalkText[language]
    if (actor.walker.blocked) return copy.blocked
    if (phase.vehicle==='green' && walkingOnRoad(actor)) return copy.green
    const label=walkingOnRoad(actor) ? copy.crossing : (phase.walk ? copy.walk : copy.wait)
    if (actor.site.light<s.nextLight) return label
    return cityCueText[language].lights[phase.vehicle]+' · '+Math.max(0,Math.ceil(distance))+' m · '+label
  }
  const aspect=light ? cityCueText[language].lights[stationPhase(s.nextLight,s.tick,s.pedestrians)]+' · ' : ''
  const ahead=s.traffic && nearestAhead(s.traffic,s)
  const warning=s.followingTicks && s.followingTicks>=30 ? queue.gap :
    ahead?.braking && ahead.at-s.along<38 ? (ahead.speed<0.1 ? queue.waiting : queue.braking) : ''
  return aspect+Math.max(0,Math.ceil(distance))+' m · '+cue+(s.fastTicks>=60 ? ' · '+speedCue(30,language) : '')+(warning ? ' · '+warning : '')
}

// Turns are announced this far ahead, in time for the lane choice.
const turnNotice=130

function cityInstruction(s:CityDriveState,language:LessonLanguage) {
  const route=cityRoute(s.scenarioId),t=cityDriveText[language],turn=route.turns[s.nextTurn]
  if (turn && turn.start-cityFront(s)<=turnNotice)
    return {voice:turn.side,text:t[turn.side]+' · '+streetIn(turn,language),metres:Math.max(0,Math.round(turn.start-cityFront(s)))}
  if (!turn && route.finish-s.along<=turnNotice) return {voice:'through' as const,text:t.goal,metres:Math.max(0,Math.round(route.finish-s.along))}
  return {voice:'follow' as const,text:t.follow+' · '+streetIn(laneAt(route,s.along),language),metres:0}
}

/** The pedestrian the driver has to let across next. */
function cityWalkerAhead(s:CityDriveState) {
  const route=cityRoute(s.scenarioId)
  return s.walkers.find(w=>onCrossing(route,w) && crossingOf(route,w.crossing).at>s.along-2.2)
}

export function cityDriveHint(s:CityDriveState,language:LessonLanguage) {
  const route=cityRoute(s.scenarioId),t=cityDriveText[language]
  if (s.outcome!=='driving') return s.outcome==='finished' ? t.finish : s.outcome==='off-route' ? t.miss :
    s.events.some(e=>e.rule==='pedestrianContact') ? t.contact :
    s.events.some(e=>e.rule==='carContact') ? queueText[language].contact :
    s.events.some(e=>e.rule==='tramContact') ? t.tramContact : t.kerb
  const parts:string[]=[]
  const light=route.lights[s.nextLight],distance=light && light.at-cityFront(s)
  if (light && distance<80) parts.push(cityCueText[language].lights[cityPhase(s.nextLight,s.tick)]+' · '+Math.max(0,Math.ceil(distance))+' m')
  if (cityWalkerAhead(s)) parts.push(t.waiting)
  const priority=cityPriority(s),lead=cityLead(s)
  if (priority) parts.push(t.giveWay[priority.reason])
  if (lead && lead.metres<Math.max(12,3*Math.abs(s.speed))) {
    const other=s.traffic![lead.actor]
    parts.push(other.speed===0 ? cityTraffic(s.scenarioId).actors[lead.actor].kind==='tram' ? t.tramStopped : t.leadStopped :
      other.braking ? t.leadBraking : s.closeTicks! >=HZ/2 ? t.lead : '')
  }
  const {text,metres}=cityInstruction(s,language)
  parts.push(text+(metres ? ' · '+metres+' m' : ''))
  const lane=laneAt(route,s.along)
  if (lane.lanes>1 && Math.abs(s.right)>1.6 && !route.turns.some(turn=>s.along>turn.start-4 && s.along<turn.end+4))
    parts.push(s.right<0 ? t.keepRight : t.keepLeft)
  if (s.opposingTicks>=HZ) parts.push(t.back)
  if (s.reservedTicks>=HZ) parts.push(t.reservedTip)
  if (s.fastTicks>=HZ) parts.push(speedCue(lane.limit,language))
  return parts.filter(Boolean).join(' · ')
}

export function navigationSpeech(state: Session, language: LessonLanguage): DrivingSpeech | undefined {
  switch (state.world) {
    case 'kamppi': {
      if (state.outcome!=='driving') return
      const actor=activeCrossing(state)
      const change=changeCue(state,language)
      if (change) return change.recording && {recording:change.recording,text:change.text}
      if (actor) return {recording:'kallio/church-yield',text:kallioVoice[language]['church-yield'],approach:actor.site.light}
      return state.passedFork ? {recording:'kallio/through',text:arrivalText[language].through} :
        {recording:'kallio/follow',text:stationText[language].follow}
    }
    case 'city-drive': {
      if (state.outcome!=='driving') return
      const actor=cityWalkerAhead(state)
      if (actor) return {recording:'kallio/church-yield',text:kallioVoice[language]['church-yield'],approach:actor.crossing}
      const {voice,text}=cityInstruction(state,language)
      return {recording:`kallio/${voice}`,text,approach:state.nextTurn}
    }
    case 'kallio': {
      if (state.route) return state.outcome==='driving' ? plannedInstruction(state,language) : undefined
      const phase = kallioNavigationPhase(state)
      if (phase) return {recording:`kallio/${phase}`,text:kallioVoice[language][phase]}
      break
    }
    case 'free-drive': {
      const turn = freeNavigation(state)
      if (turn) return {recording:`free-driving/${turn.voice}`, text:freeNavigationCaption(state, turn, language),
        approach:state.arrived ? undefined : state.lane}
      break
    }
    case 'roundabout': {
      const {voice} = roundaboutNavigation(state, undefined, language)
      if (voice) return {recording:voice, text:residentialCueText[language].voice[voice]}
      break
    }
    case 'exam-road': {
      const voice = routeVoiceCue(state)
      if (voice) return {recording:voice, text:examRoadText[language].voice[voice]}
      break
    }
    case 'rural-tour': {
      const voice = ruralVoiceCue(state)
      if (voice) return {recording:`rural-tour/${voice}`, text:examRoadText[language].rural[voice]}
      break
    }
    case 'signposted': {
      if (state.tick >= 7 * HZ) break
      const copy = ruralCueText[language]
      return {recording:`signposted/${state.detour ? 'koivula-signposted-koskela' : state.scenarioId}`,
        text:copy.destination(state.destination) + ' ' + copy.followSigns}
    }
  }
}
