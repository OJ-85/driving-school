import {cockpitGaze} from '../content/cockpit-language'
import {clearanceReading} from '../content/junction-feedback'
import {queueDistance,queueText,stationCarLabels,stationChangeText,stationFork,stationLane,
  stationLesson,stationLights,stationPoint,stationText,stationWalkText} from '../content/kamppi-station'
import type {LessonLanguage} from '../content/lesson-translations'
import {collisionEngine} from '../sim/collisions'
import {stationFront,stationGap,stationPhase,type KamppiState} from '../sim/kamppi'
import {stationWalkerPoint,walkingOnRoad} from '../sim/kamppi-crossings'
import {changeReady} from '../sim/kamppi-lane-change'
import {nearestAhead,queuePose} from '../sim/kamppi-traffic'
import type {Session} from '../sim/replay'
import {signalAtTurnStart} from '../sim/turn-signal'
import {HZ,type Input} from '../sim/vehicle'
import {cityMoments,type CityMoment} from './city-replay'
import {activeCrossing,crossingMoment,passedOnRight,stationCrossing,stationHint} from './driving-speech'
import {turnLabels} from './kallio-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {brakeLine,startedBraking} from './replay-brake'
import {amberDecision,amberResult} from './signal-replay'

const captions={
  fi:{own:'Oma auto',stop:'Pysähdyit',brake:'Jarrutus alkoi',fork:'Haarautuminen',missing:'Puuttui',
    late:'Liian myöhään',expired:'Liian aikaisin',before:'s ennen kaistanvaihtoa',forkSignal:'Oikea vilkku ennen haaraa',
    line:'Keulasta viivaan',crossed:'Keula ylitti viivan',short:'Väli alle 2 s',commit:'Et ehtinyt pysähtyä turvallisesti keltaisen syttyessä.'},
  sv:{own:'Din bil',stop:'Du stannade',brake:'Inbromsningen började',fork:'Förgreningen',missing:'Saknades',
    late:'För sent',expired:'För tidigt',before:'s före körfältsbytet',forkSignal:'Höger blinkers före förgreningen',
    line:'Från bilens front till linjen',crossed:'Fronten passerade linjen',short:'Avstånd under 2 s',commit:'Du hann inte stanna säkert när ljuset slog om till gult.'},
  en:{own:'Your car',stop:'You stopped',brake:'Braking started',fork:'Fork',missing:'Missing',
    late:'Too late',expired:'Too early',before:'s before changing lanes',forkSignal:'Right indicator before the fork',
    line:'Front to line',crossed:'Front crossed the line',short:'Gap below 2 s',commit:'There was too little room to stop safely when the light turned amber.'},
}
const colour={red:'#ff604b','red-amber':'#ff964a',amber:'#ffcb61',green:'#56ffc5'}

// On the crossing tick nextLight already points at the following stop line.
export function stationLine(s:KamppiState) {
  const index=s.crossedLight ?? s.nextLight
  const light=stationLights[index]
  if(!light) return
  const half=1.75+stationLane(light.at)-.1
  const a=stationPoint(light.at,-half),b=stationPoint(light.at,half)
  return {index,phase:stationPhase(index,s.tick,s.pedestrians),remaining:light.at-stationFront(s),
    path:'M'+a.x+' '+a.z+' L'+b.x+' '+b.z}
}

export function kamppiGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='kamppi') return
  const text=captions[language],street=stationText[language],queue=queueText[language],change=stationChangeText[language]
  const walk=stationWalkText[language],signal=turnLabels[language].signal,gaze=cockpitGaze[language]
  const lesson=stationLesson(language,end.scenarioId)
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const speed=(v:number)=>Math.round(Math.abs(v)*3.6)+' km/h'
  const own:Position[]=[],actors:Position[][]=[[],[]]
  const moments:CityMoment[]=[],checks:(CityMoment|{key:string,label:string,missing:string})[]=[]
  const passes=new Map<number,{carIndex:number,label:string}>()
  for(const event of end.events) {
    if(event.rule!=='carNearMiss') continue
    const {tick,closePass,carIndex}=event
    const label=stationCarLabels[language][carIndex]+' · '+clearanceReading(closePass,language)
    passes.set(tick,{carIndex,label})
    moments.push({tick,label,key:'pass-'+carIndex+'-'+tick,view:'above'})
  }
  const amber=new Map<number,string>()
  let prior:KamppiState|undefined
  for(const frame of frames) {
    if(frame.world!=='kamppi') return
    const {tick,x,z,traffic,pedestrians,crossedLight}=frame
    own[tick]={x,z}
    traffic?.forEach((car,i)=>actors[i][tick]={x:car.x,z:car.z})
    pedestrians?.forEach(({site,walker},i)=>actors[i][tick]=stationWalkerPoint(site,walker.x))
    const prev=prior
    prior=frame
    if(!prev) continue
    const mark=(key:string,label:string,view:CityMoment['view']='above')=>moments.push({key:key+'-'+tick,tick,label,view})
    // A crossing can coincide with amber onset. nextLight has already
    // advanced and committed has been cleared on that frame.
    const index=crossedLight ?? frame.nextLight
    if(crossedLight!==undefined) mark('line',stationCrossing(index,tick,language,pedestrians)+' · '+text.crossed)
    if(index===prev.nextLight && stationLights[index]) {
      const phase=stationPhase(index,tick,pedestrians)
      const changed=phase!==stationPhase(index,prev.tick,prev.pedestrians)
      if(changed && crossedLight===undefined) mark('light',stationCrossing(index,tick,language,pedestrians))
      if(phase==='amber') {
        const decision=changed ? amberDecision(language,stationLights[index].at-stationFront(prev),prev.speed)
          : prev.crossedLight===undefined ? amber.get(prev.tick) : undefined
        if(decision) amber.set(tick,decision)
      }
    }
    if(startedBraking(inputs,tick) && prev.speed) mark('brake',text.brake)
    if(prev.speed && !frame.speed) mark('stop',text.stop)
    if(frame.signal!==prev.signal) mark('indicator',signal[frame.signal],'driver')
    if(frame.passedFork && !prev.passedFork) {
      mark('fork',text.fork+' · '+street.station)
      if(!frame.events.some(e=>e.rule==='lane')) {
        const fault=signalAtTurnStart(frame.signal,'right',tick-frame.signalSince)
        if(frame.signal!=='right') checks.push({key:'fork-signal',label:text.forkSignal,missing:text.missing})
        else checks.push({key:'fork-signal',label:text.forkSignal+(fault?' · '+text.late:''),tick:frame.signalSince,view:'driver'})
      }
    }
    if(frame.change && prev.change) {
      if(passedOnRight(frame) && !passedOnRight(prev)) mark('passed',change.passed)
      const phase=frame.change.phase
      if(phase!==prev.change.phase && phase!=='approach') mark(phase,change[phase])
      if(phase==='changing' && prev.change.phase==='approach') {
        const ready=changeReady(prev.change,tick,frame.signal,frame.signalSince)
        for(const [kind,at,name] of [
          ['mirror',prev.change.mirror,gaze['mirror-right']],['shoulder',prev.change.shoulder,gaze['shoulder-right']],
          ['signal',frame.signal==='right'?frame.signalSince:undefined,signal.right],
        ] as const) {
          const key=kind+'-'+tick
          if(at===undefined) checks.push({key,label:name,missing:text.missing})
          else {
            const status=ready[kind]?'':(kind==='signal'?text.late:text.expired)+' · '
            checks.push({key,label:name+' · '+status+number.format((tick-at)/HZ)+' '+text.before,tick:at,view:'driver'})
          }
        }
      }
    }
    pedestrians?.forEach((actor,i)=>{
      const before=prev.pedestrians?.[i]
      const label=before && crossingMoment(actor,before,tick,language)
      if(label) mark('walk-'+i,label+' · '+(actor.site.at<stationFork?street.street:street.station))
    })
    if(frame.followingTicks===1) mark('short',text.short)
    const car=traffic && nearestAhead(traffic,frame)
    if(car && car.at-frame.along<=38) {
      const earlier=prev.traffic?.[traffic.indexOf(car)]
      if(!earlier) continue
      if(!car.speed && earlier.speed) mark('waiting',queue.waiting)
      else if(car.speed && !earlier.speed) mark('moving',queue.moving)
      else if(car.braking && !earlier.braking) mark('braking',queue.braking)
    }
  }
  const {timeline,observations,advice}=cityMoments(end,language,moments)
  function describe(frame:KamppiState) {
    const {tick,traffic,pedestrians}=frame
    const line=stationLine(frame),actor=activeCrossing(frame)
    const label=line?stationCrossing(line.index,tick,language,pedestrians):street.station
    const lines=[text.own+' · '+speed(frame.speed)]
    if(line) lines.push(label+' · '+(frame.crossedLight!==undefined?text.crossed:
      text.line+' '+(line.remaining<.01?'< 1 cm':number.format(line.remaining)+' m')))
    const pass=passes.get(tick)
    if(pass) lines.push(pass.label)
    else if(traffic) {
      const lead=nearestAhead(traffic,frame),gap=stationGap(frame,traffic)
      if(lead && gap) lines.push(stationCarLabels[language][traffic.indexOf(lead)]+' · '+speed(lead.speed)+' · '+queueDistance(gap,language))
      if(frame.followingTicks) lines.push(text.short+' · '+number.format(frame.followingTicks/HZ)+' s')
    }
    if(actor && walkingOnRoad(actor)) lines.push(actor.walker.blocked?walk.blocked:walk.crossing)
    const explanation=amber.get(tick)
    const result=line?.phase==='amber' && frame.crossedLight!==undefined
      ? amberResult(language,frame.events.some(e=>e.tick===tick && e.rule==='amberLight')) : undefined
    let tip=advice(tick)
    if(!tip && !result) {
      if(frame.crossedLight!==undefined) tip=label
      else if(!frame.committed && (!explanation || actor || traffic)) tip=stationHint(frame,language)
      else if(!explanation) tip=text.commit
    }
    const message=[explanation,result,tip].filter(Boolean).join(' ')
    return {label,reading:lines.join('\n'),message}
  }
  function project(frame:KamppiState) {
    const {tick}=frame
    const el=(id:string)=>document.getElementById('station-'+id)!
    drawTrace('trace-player',recordedTrace(own,tick))
    for(const [i,name] of ['first','second'].entries()) {
      const points=actors[i]
      drawTrace('station-'+name,points.length?recordedTrace(points,tick,frame.pedestrians ? .45 : 2.7):{past:[],future:[]})
    }
    const line=stationLine(frame)
    el('line').setAttribute('d',line?.path ?? '')
    if(line) el('line').setAttribute('stroke',colour[line.phase])
    el('brake').setAttribute('d',brakeLine(frame,inputs))
    const circles=frame.pedestrians?.map((actor,i)=>{
      if(!walkingOnRoad(actor)) return ''
      const p=actors[i][tick]
      return 'M'+(p.x-.56)+' '+p.z+' a.56 .56 0 1 0 1.12 0 a.56 .56 0 1 0 -1.12 0'
    })
    el('walker').setAttribute('d',circles?.join(' ') ?? '')
    const pass=passes.get(tick)
    const other=frame.traffic && (pass?frame.traffic[pass.carIndex]:nearestAhead(frame.traffic,frame))
    let path=''
    if(other && pass) {
      // A near miss is measured between the rotated bodies, even in adjacent lanes.
      const {car}=collisionEngine()
      const gap=car.contactShape({x:frame.x,y:frame.z},frame.heading,car,{x:other.x,y:other.z},other.heading,1)
      if(gap && gap.distance>0) path='M'+gap.point1.x+' '+gap.point1.y+' L'+gap.point2.x+' '+gap.point2.y
    } else if(other) {
      // Following distance runs along the mapped lane from front bumper to rear bumper.
      const front=stationFront(frame),rear=other.at-2.2
      if(rear>front && rear-front<38) {
        const n=Math.ceil(rear-front)
        for(let i=0;i<=n;i++) {
          const p=queuePose(front+(rear-front)*i/n)
          path+=(i?' L':'M')+p.x+' '+p.z
        }
      }
    }
    el('gap').setAttribute('d',path)
  }
  return {world:'kamppi' as const,title:lesson.title,timeline,checks,observations,describe,project}
}
