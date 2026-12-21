import {cockpitGaze} from '../content/cockpit-language'
import {freeGuideText} from '../content/free-guide-text'
import {junctionFeedback} from '../content/junction-feedback'
import {freeDriveId,freeLanes,freeStops,freeText,freeTurn} from '../content/free-driving'
import type {LessonLanguage} from '../content/lesson-translations'
import {schoolZoneText} from '../content/school-zone-text'
import {freeSignalEvidence} from '../content/turn-signal-feedback'
import {eventsFor} from '../learning/assessment'
import {freeCue,freeDirection,type FreeDriveState} from '../sim/free-driving'
import {frontGap} from '../sim/free-stop'
import {confirmedTurn} from '../sim/free-turn-signal'
import {isCheck,turnCheck} from '../sim/observation'
import type {Session} from '../sim/replay'
import {bodyPoint,HZ,type Input} from '../sim/vehicle'
import {brakeLine,startedBraking} from './replay-brake'
import {drawTrace,positionTrace} from './recorded-trace'
import {activeCrossing,freeTrafficTraces,priorityTraffic} from './free-traffic-traces'

type Moment={key:string,tick:number,label:string}
type RouteChange={reading:string,path:string,until:number}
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
  const signals=new Map<number,string>()
  const changes=new Map<number,RouteChange>()
  let change:RouteChange|undefined
  const own=positionTrace(frames),traffic=freeTrafficTraces(frames)
  const crossings=new Map<number,'walker'|'bike'|'walked'|'cycled'>()
  const cleanWalk=!end.events.some(e=>e.rule.startsWith('walker'))
  const cleanRide=!end.events.some(e=>e.rule.startsWith('cycle'))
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
  let encounter:string|undefined,braked=false
  for(let i=1;i<frames.length;i++) {
    const frame=frames[i],prev=frames[i-1]
    if(frame.world!=='free-drive' || prev.world!=='free-drive' || frame.tick===prev.tick) continue
    const {tick,signal}=frame
    const lane=freeLanes[frame.lane],street=lane.street.name
    if(frame.speedLimit!==prev.speedLimit) mark(tick,'limit',text.limit+' · '+frame.speedLimit+' km/h')
    const newDestination=frame.destination!==prev.destination
    if(newDestination) {
      const place=copy.places[frame.destination]
      mark(tick,'destination',text.destinationChanged+' · '+place)
      const reading=copy.destination+' · '+copy.places[prev.destination]+' → '+place
      change={reading,path:'',until:tick+3*HZ}
    }
    if(frame.arrived && (!prev.arrived || newDestination)) mark(tick,'arrival',text.arrival+' · '+copy.places[frame.destination])
    if(frame.gaze!==prev.gaze && isCheck(frame.gaze))
      mark(tick,'look',cockpitGaze[language][frame.gaze],false)
    if(signal!==prev.signal) mark(tick,'indicator',signal==='off' ? text.off : signal==='left' ? text.signalLeft : text.signalRight)
    if(startedBraking(inputs,tick)) mark(tick,'brake',text.brake)
    const priority=priorityTraffic(frame)
    const actor=priority && (priority.car.district ?? 'torikatu')
    if(actor!==encounter) {
      encounter=actor
      braked=false
      if(priority) mark(tick,'priority',text[priority.side]+' · '+priority.street)
    }
    // The traffic model may apply and release the brake several times during
    // one approach. Show its first application separately from any fault.
    if(priority?.car.braking && !braked) {
      const before=actor==='torikatu' ? prev.neighbour : prev.districtTraffic?.cars.find(c=>c.district===actor)
      if(before && !before.braking) mark(tick,'trafficBrake',text.trafficBrake)
      braked=true
    }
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
    if(frame.walker?.started && !prev.walker?.started) crossings.set(tick,'walker')
    if(frame.cyclist?.started && !prev.cyclist?.started) crossings.set(tick,'bike')
    if(cleanWalk && frame.walker?.yielded && !prev.walker?.yielded) crossings.set(tick,'walked')
    if(cleanRide && frame.cyclist?.yielded && !prev.cyclist?.yielded) crossings.set(tick,'cycled')
    const crossing=crossings.get(tick)
    if(crossing) mark(tick,crossing,text[crossing])

    // A bend can be a steering correction. Wait for the exit before describing the
    // earlier gaze checks, just as the simulator does when it grades a turn.
    const bend=prev.turnObservation?.bend,turn=prev.turnSignals?.turn
    if(bend && turn && !frame.turnSignals?.turn && confirmedTurn(freeLanes[turn.approachLane],lane,frame.speed)===bend.side) {
      const checks=bend.checks.map(gaze=>turnCheck(bend.side,gaze))
      const report=(['mirror','shoulder'] as const).map(key=>{
        const late=frame.events.some(e=>e.rule==='turnObservation' && e.tick===bend.tick && e.missed===key && e.checkedAt!==undefined)
        return text[key]+' · '+(checks.includes(key)?text.yes:late?text.late:text.no)
      }).join('\n')
      turns.set(bend.tick,report)
      mark(bend.tick,'turn',text[bend.side]+' · '+street)
      mark(tick,'exit',text.exit+' · '+street)
      const finding=frame.events.find(e=>e.rule==='signal' && e.tick===tick)
      // A signal can change on the exit frame itself. Prefer the confirmed evidence.
      const timing=finding?.rule==='signal' ? finding.timing : turn.timing
      if(timing && timing.side===bend.side) {
        const evidence=freeSignalEvidence(timing,finding?.rule==='signal' ? finding.signalFault : undefined,language)
        signals.set(timing.started,evidence)
        if(timing.changedAt!==undefined && timing.changedAt!==tick) signals.set(timing.changedAt,evidence)
      }
    } else if(street!==freeLanes[prev.lane].street.name) mark(tick,'street',street)

    // The car keeps its approach lane inside the junction. Compare only connected
    // exits after it emerges, including driving straight past a suggested turn.
    if(!newDestination && frame.lane!==prev.lane) {
      change=undefined
      const approach=freeLanes[prev.lane],suggested=freeTurn(prev.lane,frame.destination)
      if(suggested && suggested!==lane && !frame.arrived && frame.speed>0 &&
        lane.from===approach.to && lane.to!==approach.from) {
        const describeExit=(exit:typeof lane)=>text[freeDirection(approach,exit)]+' · '+exit.street.name
        const reading=text.suggested+' · '+describeExit(suggested)+'\n'+text.chosen+' · '+describeExit(lane)
        const {start,dx,dz}=suggested
        const path='M'+start.x+' '+start.z+'l'+dx*18+' '+dz*18
        change={reading,path,until:tick+3*HZ}
        mark(tick,'reroute',text.rerouted+' · '+copy.places[frame.destination])
      }
    }
    if(change && tick<change.until && (!frame.arrived || newDestination)) changes.set(tick,change)
  }
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    const event=end.events[index]
    mark(tick,event.rule,title,false)
    advice.set(tick,[...(advice.get(tick)??[]),tip])
    if(event.rule==='signal' && event.timing?.changedAt!==undefined && event.timing.changedAt!==tick)
      mark(event.timing.changedAt,'signal',title,false)
    if(event.rule==='turnObservation' && event.checkedAt!==undefined && event.checkedAt!==tick) {
      mark(event.checkedAt,'late',text.late,false)
      advice.set(event.checkedAt,[...(advice.get(event.checkedAt)??[]),tip])
    }
  })
  const timeline=[...moments.values()].sort((a,b)=>a.tick-b.tick)
  observations.sort((a,b)=>a.tick-b.tick)
  function describe(frame:FreeDriveState) {
    const {tick}=frame,lane=freeLanes[frame.lane],line=stopLine(frame)
    const limit=frame.speedLimit ?? lane.street.limit
    const speed=(Math.abs(frame.speed)*3.6).toLocaleString(language,{maximumFractionDigits:1})
    const lines=[lane.street.name+' · '+limit+' km/h']
    const navigation=frame.destination ? freeCue(frame,language) : copy.review
    let message=navigation
    if(frame.signal!=='off') message=text.signal
    if(frame.neighbour && Math.hypot(frame.x-lane.to.x,frame.z-lane.to.z)<18) message=text.approach
    const priority=priorityTraffic(frame)
    if(priority) {
      lines.push(text[priority.side]+' · '+priority.street+' · '+Math.round(priority.car.speed*3.6)+' km/h')
      message=line ? text.yield : junctionFeedback[language].yieldRight
    }
    const crossing=crossings.get(tick) ?? activeCrossing(frame)
    if(crossing) message=crossing==='walker' ? text.crossing : crossing==='bike' ? text.cycle : text[crossing]
    if(line && line.gap<=30 && line.gap>=-13) {
      const distance=Math.abs(line.gap).toLocaleString(language,{maximumFractionDigits:2})
      lines.push((line.gap>=0 ? text.before : text.after)+' · '+distance+' m')
      message=frame.stop?.stopped || line.gap<0 ? text.yield : text.stop
    }
    const report=turns.get(frame.turnObservation?.bend?.tick ?? tick)
    if(report) {lines.push(report);message=text.check}
    const signalEvidence=signals.get(tick)
    if(signalEvidence) lines.push(signalEvidence)
    if(priority?.car.braking) lines.push(text.other)
    message=advice.get(tick)?.join(' ') ?? message
    const reroute=changes.get(tick)
    if(reroute) {
      lines.push(reroute.reading)
      if(message!==navigation) lines.push(navigation)
    }
    return {reading:lines.join('\n'),label:schoolZoneText[language].speed+' '+speed+' km/h · '+text.limit+' '+limit,
      message}
  }
  function project(frame:FreeDriveState) {
    drawTrace('trace-player',own(frame.tick))
    const crossing=crossings.get(frame.tick)
    drawTrace('trace-traffic',traffic(frame,crossing==='walked' ? 'walker' : crossing==='cycled' ? 'bike' : crossing))
    draw('free-stop-line',stopLine(frame)?.path ?? '')
    draw('free-suggested-exit',changes.get(frame.tick)?.path ?? '')
    draw('free-brake',brakeLine(frame,inputs))
    const corner=(x:number,z:number)=>{const p=bodyPoint(frame,x,z);return p.x+' '+p.z}
    draw('free-body','M'+corner(-.9,-2.2)+' L'+corner(.9,-2.2)+' L'+corner(.9,2.2)+' L'+corner(-.9,2.2)+' Z')
  }
  return {world:'free-drive' as const,route:true,title:text.title,timeline,observations,describe,project}
}
