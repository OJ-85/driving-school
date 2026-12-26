import {cockpitGaze} from '../content/cockpit-language'
import {cityCueText} from '../content/city-cue-text'
import {cityDriveText,cityLesson,cityRoute,cityTraffic,streetIn} from '../content/city-drives'
import {laneAt,routePlace} from '../content/city-route'
import {queueDistance} from '../content/kamppi-station'
import type {LessonLanguage} from '../content/lesson-translations'
import {checkReach,cityFront,cityLead,cityPhase,cityWalkerPoint,onCrossing,type CityDriveState} from '../sim/city-drive'
import type {Session} from '../sim/replay'
import {signalAtTurnStart} from '../sim/turn-signal'
import {HZ,type Input} from '../sim/vehicle'
import {cityMoments,type CityMoment} from './city-replay'
import {cityDriveHint} from './driving-speech'
import {turnLabels} from './kallio-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {brakeLine,startedBraking} from './replay-brake'
import {amberDecision,amberResult} from './signal-replay'

const captions={
  fi:{own:'Oma auto',stop:'Pysähdyit',brake:'Jarrutus alkoi',missing:'Puuttui',late:'Liian myöhään',early:'Liian aikaisin',
    before:'s ennen käännöstä',line:'Keulasta viivaan',crossed:'Keula ylitti viivan',stopLine:'Pysäytysviiva',
    walk:'Jalankulkija lähti suojatielle',blocked:'Jalankulkija joutui pysähtymään',clear:'Jalankulkija ylitti tien'},
  sv:{own:'Din bil',stop:'Du stannade',brake:'Inbromsningen började',missing:'Saknades',late:'För sent',early:'För tidigt',
    before:'s före svängen',line:'Från bilens front till linjen',crossed:'Fronten passerade linjen',stopLine:'Stopplinje',
    walk:'En fotgängare gick ut på övergångsstället',blocked:'Fotgängaren måste stanna',clear:'Fotgängaren har korsat gatan'},
  en:{own:'Your car',stop:'You stopped',brake:'Braking started',missing:'Missing',late:'Too late',early:'Too early',
    before:'s before the turn',line:'Front to line',crossed:'Front crossed the line',stopLine:'Stop line',
    walk:'A pedestrian stepped onto the crossing',blocked:'Pedestrian forced to stop',clear:'Pedestrian clear of the road'},
}
const colour={red:'#ff604b','red-amber':'#ff964a',amber:'#ffcb61',green:'#56ffc5'}

/** The stop line ahead. On the crossing tick it is still the one just crossed. */
export function cityStopLine(s:CityDriveState,language:LessonLanguage) {
  const route=cityRoute(s.scenarioId),index=s.crossedLight ?? s.nextLight,light=route.lights[index]
  if(!light) return
  const phase=cityPhase(index,s.tick),a=routePlace(route,light.at,-1.5),b=routePlace(route,light.at,1.5)
  return {index,phase,remaining:light.at-cityFront(s),path:'M'+a.x+' '+a.z+' L'+b.x+' '+b.z,
    label:captions[language].stopLine+' '+(index+1)+' · '+cityCueText[language].lights[phase]}
}

export function cityDriveGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='city-drive') return
  const text=captions[language],copy=cityDriveText[language],labels=turnLabels[language],gaze=cockpitGaze[language]
  const route=cityRoute(end.scenarioId)
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const own:Position[]=[],moments:CityMoment[]=[]
  const checks:(CityMoment|{key:string,label:string,missing:string})[]=[]
  const amber=new Map<number,string>()
  const checkedAt=new Map<string,number>()
  let prior:CityDriveState|undefined
  for(const frame of frames) {
    if(frame.world!=='city-drive') return
    const {tick,x,z,crossedLight}=frame
    own[tick]={x,z}
    const prev=prior
    prior=frame
    if(!prev) continue
    const mark=(key:string,label:string,view:CityMoment['view']='above')=>moments.push({key:key+'-'+tick,tick,label,view})
    const line=cityStopLine(frame,language)
    if(line && crossedLight!==undefined) mark('line',line.label+' · '+text.crossed)
    if(line && line.index===prev.nextLight) {
      const changed=line.phase!==cityPhase(line.index,prev.tick)
      // Lights far ahead cannot be seen yet.
      if(changed && crossedLight===undefined && line.remaining<80) mark('light',line.label)
      if(line.phase==='amber') {
        const decision=changed ? amberDecision(language,route.lights[line.index].at-cityFront(prev),prev.speed)
          : prev.crossedLight===undefined ? amber.get(prev.tick) : undefined
        if(decision) amber.set(tick,decision)
      }
    }
    if(startedBraking(inputs,tick) && prev.speed) mark('brake',text.brake)
    if(prev.speed && !frame.speed) mark('stop',text.stop)
    if(frame.signal!==prev.signal) mark('indicator',labels.signal[frame.signal],'driver')
    for(const [key,at] of Object.entries(frame.checked)) if(at!==prev.checked[key as keyof typeof prev.checked]) checkedAt.set(key,tick)
    if(frame.nextTurn>prev.nextTurn) {
      const turn=route.turns[prev.nextTurn]
      mark('turn',labels[turn.side]+' · '+streetIn(turn,language))
      for(const kind of ['mirror','shoulder'] as const) {
        const key=`${turn.side}-${kind}` as const,at=checkedAt.get(key),place=frame.checked[key]
        const row={key:kind+'-'+tick,label:gaze[`${kind}-${turn.side}`]}
        if(at===undefined || place===undefined) checks.push({...row,missing:text.missing})
        else checks.push({...row,label:row.label+' · '+(frame.along-place>checkReach ? text.early+' · ' : '')+number.format((tick-at)/HZ)+' '+text.before,tick:at,view:'driver'})
      }
      const label=labels.signal[turn.side],key='signal-'+tick
      if(frame.signal!==turn.side) checks.push({key,label,missing:text.missing})
      else checks.push({key,label:label+' · '+(signalAtTurnStart(frame.signal,turn.side,tick-frame.signalSince) ? text.late+' · ' : '')+
        number.format((tick-frame.signalSince)/HZ)+' '+text.before,tick:frame.signalSince,view:'driver'})
    }
    frame.walkers.forEach((actor,i)=>{
      const before=prev.walkers[i],{walker}=actor
      if(walker.started && !before.walker.started) mark('walk-'+i,text.walk)
      else if(walker.blocked && !before.walker.blocked) mark('walk-'+i,text.blocked)
      else if(onCrossing(route,before) && !onCrossing(route,actor)) mark('walk-'+i,text.clear)
    })
  }
  const {timeline,observations,advice}=cityMoments(end,language,moments)
  function describe(frame:CityDriveState) {
    const line=cityStopLine(frame,language),near=line && line.remaining<80
    const lane=laneAt(route,frame.along),label=near ? line.label : streetIn(lane,language)
    const lines=[text.own+' · '+Math.round(Math.abs(frame.speed)*3.6)+' km/h · '+streetIn(lane,language)+' '+lane.limit+' km/h']
    if(near) lines.push(line.label+' · '+(frame.crossedLight!==undefined ? text.crossed :
      text.line+' '+(line.remaining<.01 ? '< 1 cm' : number.format(line.remaining)+' m')))
    const lead=cityLead(frame)
    if(lead && lead.metres<50) lines.push(copy[cityTraffic(frame.scenarioId).actors[lead.actor].kind]+' · '+queueDistance(lead,language))
    if(frame.walkers.some(w=>onCrossing(route,w))) lines.push(copy.waiting)
    const explanation=amber.get(frame.tick)
    const result=line?.phase==='amber' && frame.crossedLight!==undefined
      ? amberResult(language,frame.events.some(e=>e.tick===frame.tick && e.rule==='amberLight')) : undefined
    const tip=advice(frame.tick) ?? (result ? undefined : frame.crossedLight!==undefined ? label : cityDriveHint(frame,language))
    return {label,reading:lines.join('\n'),message:[explanation,result,tip].filter(Boolean).join(' ')}
  }
  function project(frame:CityDriveState) {
    const el=(id:string)=>document.getElementById('city-drive-'+id)!
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    const line=cityStopLine(frame,language)
    el('line').setAttribute('d',line?.path ?? '')
    if(line) el('line').setAttribute('stroke',colour[line.phase])
    const from=Math.max(0,frame.along-40),to=Math.min(route.finish,frame.along+60)
    const lane=[]
    for(let at=from;at<=to;at+=2) { const p=routePlace(route,at); lane.push(p.x.toFixed(2)+' '+p.z.toFixed(2)) }
    el('lane').setAttribute('d',lane.length>1 ? 'M'+lane.join(' L') : '')
    el('brake').setAttribute('d',brakeLine(frame,inputs))
    el('walker').setAttribute('d',frame.walkers.filter(w=>onCrossing(route,w)).map(w=>{
      const p=cityWalkerPoint(route,w.crossing,w.walker.x)
      return 'M'+(p.x-.56)+' '+p.z+' a.56 .56 0 1 0 1.12 0 a.56 .56 0 1 0 -1.12 0'
    }).join(' '))
  }
  return {world:'city-drive' as const,title:cityLesson(language,end.scenarioId).title,timeline,checks,observations,describe,project}
}
