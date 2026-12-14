import {cockpitGaze} from '../content/cockpit-language'
import {freeGuideText} from '../content/free-guide-text'
import {freeCrossing,freeCycleCrossing,freeDriveId,freeLanes,freeStops,freeText} from '../content/free-driving'
import type {LessonLanguage} from '../content/lesson-translations'
import {schoolZoneText} from '../content/school-zone-text'
import {eventsFor} from '../learning/assessment'
import {freeCue,type FreeDriveState} from '../sim/free-driving'
import {frontGap} from '../sim/free-stop'
import {confirmedTurn} from '../sim/free-turn-signal'
import {isCheck,turnCheck} from '../sim/observation'
import type {Session} from '../sim/replay'
import {bodyPoint,type Input} from '../sim/vehicle'
import {brakeLine,startedBraking} from './replay-brake'
import {drawTrace,positionTrace} from './recorded-trace'
import {freeTrafficTraces} from './free-traffic-traces'

type Moment={key:string,tick:number,label:string}
const draw=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)
function stopLine(f:FreeDriveState) {
  const lane=freeLanes[f.lane],sign=f.stop && freeStops.get(lane)
  if(!sign) return
  const gap=frontGap(f,lane,sign.setback)
  const x=lane.to.x-lane.dx*sign.setback,z=lane.to.z-lane.dz*sign.setback
  return {gap,lane,setback:sign.setback,path:'M'+x+' '+z+' l'+(-lane.dz*lane.street.width/2)+' '+lane.dx*lane.street.width/2}
}

export function freeDriveGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='free-drive' || end.scenarioId!==freeDriveId) return
  const text=freeGuideText[language],copy=freeText[language]
  const moments=new Map<number,Moment>(),observations:Moment[]=[]
  const advice=new Map<number,string[]>(),turns=new Map<number,string>()
  const own=positionTrace(frames),traffic=freeTrafficTraces(frames)
  // Keep one button for simultaneous events. Preserve the separate observations
  // for the cockpit selector, which already groups actions with the gaze log.
  function mark(tick:number,key:string,label:string,observation=true) {
    const moment={tick,key:key+'-'+tick,label}
    if(observation) observations.push(moment)
    const row=moments.get(tick)
    if(!row) moments.set(tick,{...moment})
    else if(key==='stop' && row.key.startsWith('line-')) row.label=label
    else {
      const parts=new Set([...row.label.split(' · '),...label.split(' · ')])
      row.label=[...parts].join(' · ')
    }
  }
  for(let i=1;i<frames.length;i++) {
    const frame=frames[i],prev=frames[i-1]
    if(frame.world!=='free-drive' || prev.world!=='free-drive' || frame.tick===prev.tick) continue
    const {tick,signal}=frame
    const lane=freeLanes[frame.lane],street=lane.street.name
    if(frame.speedLimit!==prev.speedLimit) mark(tick,'limit',text.limit+' · '+frame.speedLimit+' km/h')
    if(frame.arrived && !prev.arrived) mark(tick,'arrival',text.arrival+' · '+copy.places[frame.destination])
    if(frame.gaze!==prev.gaze && isCheck(frame.gaze))
      mark(tick,'look',cockpitGaze[language][frame.gaze],false)
    if(signal!==prev.signal) mark(tick,'indicator',signal==='off' ? text.off : signal==='left' ? text.signalLeft : text.signalRight)
    if(startedBraking(inputs,tick)) mark(tick,'brake',text.brake)
    if(frame.stop?.stopped && !prev.stop?.stopped) mark(tick,'halt',text.halt)
    const line=stopLine(prev)
    if(line) {
      const gap=frontGap(frame,line.lane,line.setback)
      if(line.gap>=0 && gap<0) mark(tick,'line',text.line)
      if(gap<=30 && gap>=-6) {
        if(!frame.stop?.stopped && prev.speed>0 && frame.speed===0) mark(tick,'outside',text.outside)
        if(prev.speed===0 && frame.speed>0) mark(tick,'move',text.move)
      }
    }
    if(frame.walker?.started && !prev.walker?.started) mark(tick,'walker',text.walker)
    if(frame.cyclist?.started && !prev.cyclist?.started) mark(tick,'bike',text.bike)
    if(frame.walker?.yielded && !prev.walker?.yielded) mark(tick,'walked',text.clear)
    if(frame.cyclist?.yielded && !prev.cyclist?.yielded) mark(tick,'cycled',text.clear)

    // A bend can be a steering correction. Wait for the exit before describing the
    // earlier gaze checks, just as the simulator does when it grades a turn.
    const bend=prev.turnObservation?.bend,turn=prev.turnSignals?.turn
    if(bend && turn && !frame.turnSignals?.turn && confirmedTurn(freeLanes[turn.approachLane],lane,frame.speed)===bend.side) {
      const checks=bend.checks.map(gaze=>turnCheck(bend.side,gaze))
      const report=(['mirror','shoulder'] as const).map(key=>text[key]+' · '+(checks.includes(key)?text.yes:text.no)).join('\n')
      turns.set(bend.tick,report)
      mark(bend.tick,'turn',text[bend.side]+' · '+street)
      mark(tick,'exit',text.exit+' · '+street)
    } else if(street!==freeLanes[prev.lane].street.name) mark(tick,'street',street)
  }
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    const event=end.events[index]
    mark(tick,event.rule,title,false)
    advice.set(tick,[...(advice.get(tick)??[]),tip])
  })
  const timeline=[...moments.values()].sort((a,b)=>a.tick-b.tick)
  observations.sort((a,b)=>a.tick-b.tick)
  function describe(frame:FreeDriveState) {
    const {tick}=frame,lane=freeLanes[frame.lane],line=stopLine(frame)
    const limit=frame.speedLimit ?? lane.street.limit
    const speed=(Math.abs(frame.speed)*3.6).toLocaleString(language,{maximumFractionDigits:1})
    const lines=[lane.street.name+' · '+limit+' km/h']
    let message=frame.destination ? freeCue(frame,language) : copy.review
    if(frame.signal!=='off') message=text.signal
    if(frame.neighbour && Math.hypot(frame.x-lane.to.x,frame.z-lane.to.z)<18) message=text.approach
    if(frame.walker && Math.abs(frame.x)<6 && Math.abs(frame.z-freeCrossing.z)<12) message=text.crossing
    if(frame.cyclist && Math.abs(frame.x)<6 && Math.abs(frame.z-freeCycleCrossing.z)<12) message=text.cycle
    if(line && line.gap<=30 && line.gap>=-13) {
      const distance=Math.abs(line.gap).toLocaleString(language,{maximumFractionDigits:2})
      lines.push((line.gap>=0 ? text.before : text.after)+' · '+distance+' m')
      message=frame.stop?.stopped || line.gap<0 ? text.yield : text.stop
    }
    const report=turns.get(frame.turnObservation?.bend?.tick ?? tick)
    if(report) {lines.push(report);message=text.check}
    if(frame.neighbour?.forced || frame.districtTraffic?.cars.some(car=>car.forced)) lines.push(text.other)
    return {reading:lines.join('\n'),label:schoolZoneText[language].speed+' '+speed+' km/h · '+text.limit+' '+limit,
      message:advice.get(tick)?.join(' ') ?? message}
  }
  function project(frame:FreeDriveState) {
    drawTrace('trace-player',own(frame.tick))
    drawTrace('trace-traffic',traffic(frame))
    draw('free-stop-line',stopLine(frame)?.path ?? '')
    draw('free-brake',brakeLine(frame,inputs))
    const corner=(x:number,z:number)=>{const p=bodyPoint(frame,x,z);return p.x+' '+p.z}
    draw('free-body','M'+corner(-.9,-2.2)+' L'+corner(.9,-2.2)+' L'+corner(.9,2.2)+' L'+corner(-.9,2.2)+' Z')
  }
  return {world:'free-drive' as const,route:true,title:text.title,timeline,observations,describe,project}
}
