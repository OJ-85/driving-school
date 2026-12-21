import {cockpitGaze} from '../content/cockpit-language'
import {approachPosition,turnObservationBrief,turnPositionText} from '../content/kallio-route-drive'
import {turnSignalTiming} from '../content/turn-signal-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import type {KallioState} from '../sim/kallio'
import {turnCheck} from '../sim/observation'
import type {Session} from '../sim/replay'
import {bodyPoint,HZ,type Input} from '../sim/vehicle'
import {cityMoments,type CityMoment} from './city-replay'
import {kallioDrivingHint} from './driving-speech'
import {kallioCrossingsGuide} from './kallio-crossing-guide'
import {arrivalLabels,kallioArrivalGuide} from './kallio-arrival-guide'
import {kallioReplay,turnLabels} from './kallio-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {brakeLine} from './replay-brake'

const captions={
  fi:{title:'Ajolinja ja käännökset',own:'Oma auto',other:'Vastaantulija',missing:'Puuttui',wrong:'Väärä suunta',
    late:'Liian myöhään',cancelled:'Sammui kesken',before:'s ennen käännöstä',after:'s käännöksen alusta'},
  sv:{title:'Körlinje och svängar',own:'Din bil',other:'Mötande bil',missing:'Saknades',wrong:'Fel riktning',
    late:'För sent',cancelled:'Slocknade under svängen',before:'s före svängen',after:'s från svängens början'},
  en:{title:'Path and turns',own:'Your car',other:'Oncoming car',missing:'Missing',wrong:'Wrong direction',
    late:'Too late',cancelled:'Cancelled during turn',before:'s before turning',after:'s from turn start'},
}

export function approachRuler(frame:KallioState) {
  const sample=frame.turnPosition?.sample
  if(sample?.tick!==frame.tick) return
  const road=approachPosition(frame)
  if(road?.key!==sample.entry) return
  const origin={x:frame.x,z:frame.z,heading:road.heading}
  const centre=bodyPoint(origin,-sample.right,0)
  const a=bodyPoint(origin,-sample.right,-2.5),b=bodyPoint(origin,-sample.right,2.5)
  return {centre:'M'+a.x+' '+a.z+' L'+b.x+' '+b.z,offset:'M'+centre.x+' '+centre.z+' L'+frame.x+' '+frame.z}
}

export function kallioGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='kallio') return
  const text=captions[language],copy=turnLabels[language],gaze=cockpitGaze[language]
  const title=end.route?text.title:arrivalLabels[language].title
  const {labels,overhead,turns}=kallioReplay(frames,inputs,[],language)
  const crossings=kallioCrossingsGuide(end,inputs,language)
  const arrival=kallioArrivalGuide(end,inputs,language)
  const own:Position[]=[],other:Position[]=[]
  const moments:CityMoment[]=[],checks:(CityMoment|{key:string,label:string,missing:string})[]=[]
  const readings=new Map<number,string>(),positions=new Set<number>()
  const format=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  for(const frame of frames) {
    if(frame.world!=='kallio') return
    const {tick,x,z,oncoming}=frame
    own[tick]={x,z}
    crossings.capture(frame)
    arrival.capture(frame)
    if(oncoming) other[tick]={x:oncoming.x,z:oncoming.z}
    const label=labels.get(tick)
    if(label) moments.push({tick,key:'route-'+tick,label,view:overhead.has(tick)?'above':'driver'})
  }
  for(const [index,turn] of turns.entries()) {
    const {tick,started,side,sample}=turn
    const first=frames[started],prior=frames[tick-1]
    if(first.world!=='kallio' || prior.world!=='kallio') continue
    const prefix=turns.length>1 ? (index+1)+' · ' : ''
    const timed=(kind:string,name:string,at?:number,status?:string)=>{
      const key=kind+'-'+started,label=prefix+name
      if(at===undefined) checks.push({key,label,missing:status ?? text.missing})
      else {
        const timing=format.format(Math.abs(started-at)/HZ)+' '+(at<started?text.before:text.after)
        checks.push({key,tick:at,label:[label,status,timing].filter(Boolean).join(' · '),view:'driver'})
      }
    }
    // A turn is only confirmed at the exit. Use the grader's approach log, which
    // resets at that exit, and include a check first made on the final tick.
    const log=prior.turnObservation
    if(log) {
      for(const kind of ['mirror','shoulder'] as const) {
        const seen=log.entry===turn.entry && log.checks.find(c=>turnCheck(side,c.gaze)===kind)
        const fault=end.events.find(e=>e.rule==='turnObservation' && e.tick===started && e.missed===kind)
        const at=seen?seen.tick:fault?.rule==='turnObservation'?fault.checkedAt:undefined
        const check=at===undefined?undefined:frames[at]
        const name=check?.world==='kallio'?gaze[check.gaze]:gaze[`${kind}-${side}`]
        timed(kind,name,at,at!==undefined && at>=started?text.late:undefined)
      }
    }
    const event=end.events.find(e=>e.rule==='signal' && e.tick===tick)
    const fault=event?.rule==='signal'?event:undefined
    // The wrong indicator can first appear after steering has already begun.
    const active=first.signal!=='off' ? first : frames.slice(started+1,tick+1).find(f=>f.world==='kallio' && f.signal!=='off')
    const signalTick=fault?.signalLeadTicks!==undefined ? started-fault.signalLeadTicks :
      active?.world==='kallio' ? active.turnSignals?.since : undefined
    const signal=active?.world==='kallio' ? active.signal : side
    timed('signal',copy.signal[signal],signalTick,fault?text[fault.signalFault]:undefined)
    if(signalTick!==undefined && signal===side) readings.set(started,turnSignalTiming((started-signalTick)/HZ,language))
    if(sample) {
      positions.add(sample.tick)
      readings.set(sample.tick,turnPositionText[language].evidence(Math.round(sample.remaining),
        sample.right.toLocaleString(language,{maximumFractionDigits:1})))
    }
  }
  moments.push(...crossings.moments,...arrival.moments)
  const {timeline,observations,advice}=cityMoments(end,language,moments)
  const speed=(v:number)=>Math.round(Math.abs(v)*3.6)+' km/h'
  function describe(frame:KallioState) {
    const {tick,oncoming}=frame
    const crossing=crossings.describe(frame)
    const destination=arrival.describe(frame)
    const label=[labels.get(tick),crossing.label,destination.label].filter(Boolean).join(' · ') || title
    const lines=[text.own+' · '+speed(frame.speed)]
    if(oncoming && Math.abs(oncoming.at-frame.along)<45) lines.push(text.other+' · '+speed(oncoming.speed))
    lines.push(...crossing.lines,...destination.lines)
    const measurement=readings.get(tick)
    if(measurement && !advice(tick)?.includes(measurement)) lines.push(measurement)
    const turn=turns.find(t=>t.sample?.tick===tick || t.started===tick)
    const hint=turn?.sample?.tick===tick?turnPositionText[language][turn.side]:
      turn && frame.turnObservation?turnObservationBrief[language]:kallioDrivingHint(frame,language)
    return {label,reading:lines.join('\n'),message:advice(tick) ?? crossing.hint ?? destination.hint ?? hint}
  }
  function project(frame:KallioState) {
    crossings.project(frame)
    arrival.project(frame)
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    drawTrace('trace-traffic',frame.oncoming?recordedTrace(other,frame.tick):{past:[],future:[]})
    const ruler=positions.has(frame.tick)?approachRuler(frame):undefined
    document.getElementById('kallio-centre')!.setAttribute('d',ruler?.centre ?? '')
    document.getElementById('kallio-offset')!.setAttribute('d',ruler?.offset ?? '')
    document.getElementById('kallio-brake')!.setAttribute('d',brakeLine(frame,inputs))
  }
  return {world:'kallio' as const,title,timeline,checks,observations,describe,project}
}
