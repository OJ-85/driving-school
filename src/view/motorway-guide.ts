import {cockpitGaze} from '../content/cockpit-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {motorwayGuideText} from '../content/motorway-guide-text'
import {motorway,motorwayLaneX,motorwayRampSign,winterMotorway} from '../content/motorway-road'
import {peltotieGuideText} from '../content/peltotie-guide-text'
import {ruralReview} from '../content/rural-feedback'
import {eventsFor} from '../learning/assessment'
import {freshMotorwayCheck,motorwayHalfLength,motorwayLimit,motorwayLimitChanges,upcomingMotorwayLimit,type MotorwayState} from '../sim/motorway'
import type {Session} from '../sim/replay'
import {bodyPoint,driverEye,type Input} from '../sim/vehicle'
import {turnLabels} from './kallio-replay'
import {brakeLine,startedBraking} from './replay-brake'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const {map,triggers}=motorway
const lane=motorwayLaneX('right')
type Moment={tick:number,key:string,label:string}
type Check={key:string,tick?:number,label:string,missing?:string,status:'valid'|'expired'|'late'|'missing'}
type Neighbour={index:number,gap:number,speed:number,braking:boolean}
const path=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)

// Only the right through lane supplies the merging gap. Keep every car on
// its own recorded path when the nearest car passes the learner.
export function motorwayGap(frame:MotorwayState) {
  let front:Neighbour|undefined,rear:Neighbour|undefined,beside=false
  const half=motorwayHalfLength(frame.heading)
  for(const [index,car] of frame.traffic.entries()) {
    if(car.x!==lane || car.direction!==-1) continue
    const gap=Math.abs(frame.z-car.z)-half-2.2
    const item={index,gap,speed:car.speed,braking:car.braking}
    if(gap<0) beside=true
    else if(car.z<frame.z) {
      if(!front || gap<front.gap) front=item
    } else if(!rear || gap<rear.gap) rear=item
  }
  return {front,rear,beside,half}
}

export function motorwayGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='motorway') return
  const text=motorwayGuideText[language],road=ruralReview[language],common=peltotieGuideText[language]
  const gazes=cockpitGaze[language],signals=turnLabels[language].signal
  const observations:Moment[]=[],checks:Check[]=[]
  const own:Position[]=[],traffic:Position[][]=end.traffic.map(()=>[])
  const drive=frames.filter(f=>f.world==='motorway')
  function check(frame:MotorwayState,side:'left'|'right',kind:'mirror'|'shoulder',at:number|null) {
    const gaze=`${kind}-${side}` as const
    const key=gaze+'-'+frame.tick
    let tick=at
    if(tick===null) {
      for(let i=frame.tick;i<drive.length && drive[i].phase===frame.phase;i++) {
        if(drive[i].gaze===gaze) { tick=i; break }
      }
    }
    if(tick===null) checks.push({key,label:gazes[gaze],status:'missing',missing:common.missing})
    else {
      const status=at===null ? 'late' : freshMotorwayCheck(frame.tick,at) ? 'valid' : 'expired'
      checks.push({key,tick,label:gazes[gaze]+' · '+common[status],status})
    }
  }
  for(const frame of drive) {
    const {tick,phase,x,z}=frame
    if(own[tick]) continue
    own[tick]={x,z}
    frame.traffic.forEach((car,i)=>{if(car.x===lane) traffic[i][tick]={x:car.x,z:car.z}})
    if(!tick) continue
    const prev=drive[tick-1]
    const add=(key:string,label:string)=>observations.push({key,tick,label})
    if(frame.signal!==prev.signal) add('signal-'+tick,signals[frame.signal])
    if(startedBraking(inputs,tick)) add('brake-'+tick,text.brake)
    if(z<=map.exitBoardZ && prev.z>map.exitBoardZ) add('board',text.board)
    if(phase!==prev.phase && (phase==='merging' || phase==='leaving')) {
      const side=phase==='merging' ? 'left' : 'right'
      add(phase+'-'+tick,phase==='merging' ? text.merge : text.leave)
      check(frame,side,'mirror',prev.mirrorAt)
      check(frame,side,'shoulder',prev.shoulderAt)
    }
    if(frame.mergedAt===tick) add('merged',road.merged)
    if(frame.exitAt===tick) add('exit',road.exitLane)
  }
  for(const {tick,limit,ahead} of motorwayLimitChanges(drive))
    observations.push({tick,key:(ahead ? 'ahead-' : 'limit-')+limit,label:ahead ? road.limitAhead(limit) : road.currentLimit(limit)})
  observations.sort((a,b)=>a.tick-b.tick)
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  const metres=(m:number)=>number.format(m)+'\u00a0m'
  const speed=(v:number)=>Math.round(v*3.6)+'\u00a0km/h'
  const detail=(n:Neighbour)=>[metres(n.gap),speed(n.speed),n.braking && text.braking].filter(Boolean).join(' · ')
  function describe(frame:MotorwayState) {
    const {tick,phase,z}=frame
    const upcoming=upcomingMotorwayLimit(frame)
    const lines=[road.currentLimit(motorwayLimit(frame))]
    if(upcoming!==null) lines.push(road.limitAhead(upcoming),text.distance+' · '+metres(z-winterMotorway.variableSign.z))
    if(phase!=='exit') {
      const {front,rear,beside}=motorwayGap(frame)
      lines.push(text.lane)
      if(beside) lines.push(common.beside)
      if(front) {
        lines.push(common.ahead+' · '+detail(front))
        const target=triggers.followingSeconds
        if(frame.speed>0) lines.push(common.target+' · '+target+'\u00a0s / '+metres(target*frame.speed*Math.cos(frame.heading)))
      }
      if(rear) {
        lines.push(text.behind+' · '+detail(rear))
        if(rear.speed>frame.speed*Math.cos(frame.heading)) lines.push(text.approaching)
      }
    } else if(z>map.rampSignZ) lines.push(text.distance+' · '+metres(z-map.rampSignZ))
    const message=advice.get(tick)?.join(' ') ??
      (checks.some(c=>c.tick===tick) ? common.timing(triggers.checkSeconds) :
        phase==='entry' || phase==='merging' ? text.join :
        phase==='exit' ? text.ramp : upcoming!==null ? text.winter :
        phase==='leaving' || z<=map.exitBoardZ ? text.exit : text.main)
    const label=[speed(frame.speed),gazes[frame.gaze],frame.signal!=='off' && signals[frame.signal]].filter(Boolean).join(' · ')
    return {message,label,reading:lines.join('\n')}
  }

  function project(frame:MotorwayState) {
    const {tick,z,gaze}=frame
    const {front,rear,half}=motorwayGap(frame)
    drawTrace('trace-player',recordedTrace(own,tick))
    const lines:string[]=[],brakes:string[]=[]
    // Traffic stays in its lane. Clip the straight traces at nearby cars
    // so the learner and every visible brake light remain unobstructed.
    const positions=frame.traffic.filter(c=>c.x===lane).map(c=>c.z)
    if(Math.abs(frame.x-lane)<1.5) positions.push(z)
    for(const [index,car] of frame.traffic.entries()) {
      if(car.x!==lane) continue
      const trace=recordedTrace(traffic[index],tick)
      const south=Math.min(...positions.filter(p=>p>car.z))-2.7
      const north=Math.max(...positions.filter(p=>p<car.z))+2.7
      for(const points of [trace.past,trace.future]) {
        if(points.length<2) continue
        const start=Math.min(south,points[0].z),finish=Math.max(north,points.at(-1)!.z)
        if(start>finish) lines.push(`M${lane} ${start} V${finish}`)
      }
      if(car.braking) brakes.push(`M${lane-1.1} ${car.z+2.3} h2.2`)
    }
    path('motorway-traffic',lines.join(' '))
    path('motorway-pedal',brakeLine(frame,inputs))
    path('motorway-brakes',brakes.join(' '))
    function bracket(n:Neighbour|undefined,sign:number) {
      if(!n || frame.phase==='exit') return ''
      const start=z+sign*half,finish=frame.traffic[n.index].z-sign*2.2
      return `M-.55 ${start} h1.1 m-.55 0 V${finish} m-.55 0 h1.1`
    }
    path('motorway-gaps',bracket(front,-1)+bracket(rear,1))
    const eye=driverEye(frame)
    const side=gaze==='mirror-left' || gaze==='shoulder-left' ? -1 : gaze==='mirror-right' || gaze==='shoulder-right' ? 1 : 0
    const shoulder=gaze.startsWith('shoulder-')
    const target=bodyPoint(frame,side*(shoulder ? 8 : 3.8),shoulder ? 3 : 14)
    path('motorway-look',side || gaze==='mirror-center' ? `M${eye.x} ${eye.z} L${target.x} ${target.z}` : '')
    const sign=frame.phase==='exit' ? motorwayRampSign : frame.scenarioId===winterMotorway.id ? winterMotorway.variableSign : undefined
    path('motorway-sign',sign ? `M${sign.x} ${sign.z} h-5.5` : '')
  }
  return {world:'motorway' as const,title:text.title,timeline,observations,checks,describe,project}
}
