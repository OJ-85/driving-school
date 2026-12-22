import {clearanceReading,junctionFeedback} from '../content/junction-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import {junctionNetwork} from '../content/road-scenarios'
import {priorityRoad} from '../content/priority-road'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {carHalfSize} from '../sim/collisions'
import {ambulanceBody} from '../sim/emergency-vehicle'
import {tramHalfLength,tramHalfWidth} from '../content/tram-road'
import {junctions,junctionStreet,lineZ,passedPlayerLane,priorityApproach,stopTolerance,type State} from '../sim/intersection'
import type {CrossCar} from '../sim/junction-flow'
import type {Session} from '../sim/replay'
import type {Input} from '../sim/vehicle'
import {approachingCar} from './junction-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {brakeLine,startedBraking} from './replay-brake'
import {replayUnits} from './replay-units'

const labels={
  fi:{brake:'Oma jarrutus',early:'Pysähdys ennen harjoituksen pysähtymisaluetta',line:'Viivalle',past:'Viivan yli',entry:'Risteykseen',car:'Auto'},
  sv:{brake:'Din inbromsning',early:'Stopp före övningens stoppområde',line:'Till linjen',past:'Förbi linjen',entry:'Till korsningen',car:'Bil'},
  en:{brake:'Your braking',early:'Stopped short of the practice zone',line:'To stop line',past:'Past stop line',entry:'To junction',car:'Car'},
}

const exampleBrake={fi:'Keltaisen auton jarrutus',sv:'Den gula bilens inbromsning',en:'Yellow car braking'}

const lateStopText={
  fi:{label:'Pysähdys viivan jälkeen',message:(gap:string)=>`Auto pysähtyi vasta, kun keula oli ${gap} viivan yli. Vertaa pysähdystä viivan ylityshetkeen.`},
  sv:{label:'Stopp efter linjen',message:(gap:string)=>`När bilen stannade var fronten ${gap} förbi linjen. Jämför med ögonblicket då du passerade linjen.`},
  en:{label:'Stopped past the line',message:(gap:string)=>`Your front bumper was ${gap} past the line when you stopped. Compare this with the moment you crossed the line.`},
}

// In these straight junctions the vehicle footprints are perpendicular.
// Measure between their closest edges, including when one axis overlaps.
export function crossingSize(car:CrossCar|NonNullable<State['tram']>) {
  if('dwellTicks' in car) return {x:tramHalfWidth,y:tramHalfLength}
  return car.ambulance ? ambulanceBody : carHalfSize
}

export function junctionGap(frame:State,car:CrossCar|NonNullable<State['tram']>) {
  const body=crossingSize(car)
  const axis=(a:number,b:number,ha:number,hb:number)=>{
    if(a+ha<b-hb) return [a+ha,b-hb]
    if(b+hb<a-ha) return [a-ha,b+hb]
    const mid=(Math.max(a-ha,b-hb)+Math.min(a+ha,b+hb))/2
    return [mid,mid]
  }
  const [x,u]=axis(frame.x,car.x,carHalfSize.x,body.y)
  const [z,v]=axis(frame.z,car.z,carHalfSize.y,body.x)
  return {distance:Math.hypot(u-x,v-z),path:x===u && z===v?'':'M'+x+' '+z+' L'+u+' '+v}
}

type Side='left'|'right'
type MapBounds={left:number,width:number}
const readingRange=45

// Use the same distance cutoff for numbered observation cues, readings and badges.
export function rightCarNumber(frame:State) {
  const car=approachingCar(frame)
  if(car?.id!==undefined && junctionGap(frame,car).distance<=readingRange) return car.id+1
}

// Keep the number next to the correct lane, even when both cars are passing
// the same point. The outline uses metres and the badge uses screen pixels.
function markCar(side:Side|'cleared',car:CrossCar|undefined,incident:boolean,bounds:MapBounds,scale:number) {
  const marker=document.getElementById('junction-'+side+'-car')!
  if(car?.id===undefined || car.x<bounds.left || car.x>bounds.left+bounds.width) {
    marker.setAttribute('display','none')
    return
  }
  marker.setAttribute('display','inline')
  const body=marker.querySelector('rect')!,badge=marker.querySelector('g')!
  const {x:halfWidth,y:halfLength}=carHalfSize
  marker.setAttribute('transform',`translate(${car.x} ${car.z})`)
  marker.setAttribute('stroke',incident ? '#ffcb61' : '#8ee8ff')
  body.setAttribute('x',String(-halfLength))
  body.setAttribute('y',String(-halfWidth))
  body.setAttribute('width',String(2*halfLength))
  body.setAttribute('height',String(2*halfWidth))
  const left=(bounds.left-car.x)/scale,right=left+bounds.width/scale
  const dx=Math.max(left+19,Math.min(right-19,side==='cleared' ? -22 : -car.direction*22))
  const dz=car.direction*25
  badge.setAttribute('transform',`translate(${scale*dx} ${car.direction*halfWidth+scale*dz}) scale(${scale})`)
  badge.querySelector('path')!.setAttribute('d',`M0 0 L${-dx} ${-dz}`)
  const label=badge.querySelector('text')!,number=String(car.id+1)
  if(label.textContent!==number) label.textContent=number
}

export function junctionMeasurements(frames:readonly Session[],inputs:readonly Input[],language:LessonLanguage,exampleCar?:string) {
  const end=frames.at(-1)
  if(end?.world!=='street') return
  const stop=end.junction==='stop',hasLine=stop || junctions[end.junction].control==='signals'
  const edge=(z:number)=>hasLine ? lineZ : end.junction==='priority' ? priorityApproach(z).crossing.entryZ : junctionNetwork.entryZ
  const copy=sharedStreetReplayText[language],text=labels[language],feedback=junctionFeedback[language]
  const {distance,speed}=replayUnits(language)
  const own:Position[]=[],tracks=new Map<number,{start:number,points:Position[]}>()
  const moments:{key:string,tick:number,label:string}[]=[]
  const selected={left:new Map<number,number>(),right:new Map<number,number>()}
  let clearance:{tick:number,actor:number}|undefined
  let lateStop:{tick:number,last:number,message:string}|undefined
  for(const event of end.events) {
    if(event.actor===undefined || !event.side) continue
    const lane=selected[event.side]
    lane.set(event.tick,event.actor)
    // The grader confirms the minimum only once the gap starts increasing.
    if(event.rule==='nearMiss' && event.closePass) {
      if(!lane.has(event.tick-1)) lane.set(event.tick-1,event.actor)
      const vehicle=end.flow && feedback.vehicle+' '+(event.actor+1)
      const label=[copy.closest,feedback[event.side],vehicle,clearanceReading(event.closePass,language)].filter(Boolean).join(' · ')
      moments.push({tick:event.tick-1,key:'closest-'+event.actor,label})
    }
  }
  let braked=false,previous:State|undefined
  for(const frame of frames) {
    if(frame.world!=='street' || previous?.tick===frame.tick) continue
    const {x,z,tick,traffic}=frame
    own.push({x,z})
    for(const [index,car] of traffic.entries()) {
      if(car.ambulance) continue // The dedicated replay follows the entire vehicle until its rear clears.
      // Render slots and array indices are reused in busy traffic. A flow ID
      // follows one car from insertion to removal. Fixed scenarios use indices.
      const id=car.id ?? index
      // Pin the clearance marker to the exact car, even when another one follows.
      if(!clearance && previous && frame.junction==='priority' && car.direction===-1 && passedPlayerLane(car,x)) {
        const {crossing,beforeEntry}=priorityApproach(z)
        const prior=car.id===undefined ? previous.traffic[index] : previous.traffic.find(c=>c.id===id)
        if(beforeEntry && crossing.code==='B2' && priorityRoad.byLane.get(car.laneFrom)===crossing && prior && !passedPlayerLane(prior,x)) {
          clearance={tick,actor:id}
        }
      }
      let track=tracks.get(id)
      if(!track) {
        track={start:tick,points:[]}
        tracks.set(id,track)
      }
      track.points.push({x:car.x,z:car.z})
    }
    const remaining=z-carHalfSize.y-edge(z)
    if(!frame.turner && !braked && startedBraking(inputs,tick)) {
      braked=true
      const brakeLabel=exampleCar ? exampleBrake[language] : text.brake
      moments.push({key:'own-brake',tick,label:brakeLabel+' · '+speed(previous?.speed ?? frame.speed)})
    }
    if(stop && previous && previous.speed>0 && frame.speed===0 && frame.outcome!=='collision') {
      if(remaining>stopTolerance) moments.push({key:'short-'+tick,tick,label:text.early+' · '+distance(remaining)})
      // Only the first full stop after a recorded miss explains the overrun.
      // A later stop to give way after an accepted stop is a separate action.
      if(!lateStop && remaining<0 && frame.events.some(event=>event.rule==='stop')) {
        const late=lateStopText[language], gap=distance(-remaining)
        lateStop={tick,last:tick,message:late.message(gap)}
        moments.push({key:'lateStop',tick,label:late.label+' · '+gap})
      }
    }
    // Keep the explanation readable while stationary, until a fresh observation or incident.
    if(lateStop && previous?.tick===lateStop.last && frame.speed===0 && frame.gaze===previous.gaze &&
      frame.events.length===previous.events.length && frame.outcome==='driving') lateStop.last=tick
    previous=frame
  }

  function traffic(frame:State,side:Side) {
    if(frame.traffic[0]?.ambulance) return
    // Keep original indices for scripted actors and track IDs for continuous traffic.
    const crossing=frame.junction==='priority' ? priorityApproach(frame.z).crossing : undefined
    const cars=crossing ? frame.traffic.filter(car=>priorityRoad.byLane.get(car.laneFrom)===crossing) : frame.traffic
    const priority=selected[side].get(frame.tick)
    const involved=priority===undefined ? undefined : cars.find(car=>(car.id ?? frame.traffic.indexOf(car))===priority && (car.direction===1?'left':'right')===side)
    // At the Pajukatu clearance marker follow the car that just cleared the
    // player, even if a second car is already approaching from the right.
    const cleared=clearance?.tick===frame.tick && side==='right' ?
      cars.find(car=>(car.id ?? frame.traffic.indexOf(car))===clearance.actor) : undefined
    const departing=cars.find(car=>car.direction===(side==='right'?-1:1) && Math.abs(car.x-frame.x)<=12)
    const car=involved ?? cleared ?? approachingCar({traffic:cars,x:frame.x},side) ?? departing
    if(!car) return
    const track=tracks.get(car.id ?? frame.traffic.indexOf(car))!
    return {car,track,gap:junctionGap(frame,car),incident:!!involved}
  }

  function reading(frame:State) {
    const remaining=frame.z-carHalfSize.y-edge(frame.z)
    const lines=[(exampleCar ?? copy.own)+' · '+speed(frame.speed,junctionStreet(frame.junction,frame.z).limit)]
    if(remaining>=0) lines.push((hasLine?text.line:text.entry)+' '+distance(remaining))
    else if(hasLine && (remaining>=-5 || atLateStop(frame.tick))) lines.push(text.past+' '+distance(-remaining))
    const others:string[]=[]
    for(const side of ['left','right'] as const) {
      const current=traffic(frame,side)
      if(!current || current.gap.distance>readingRange) continue
      const car=current.car.id===undefined ? text.car : text.car+' '+(current.car.id+1)
      const gap=copy.gap+' '+distance(current.gap.distance)
      const name=car+' '+feedback[side]
      // On a phone the incident and its gap should come before the other lane.
      if(current.incident && frame.flow) lines.push([name,gap,speed(current.car.speed)].join(' · '))
      else others.push([name,speed(current.car.speed),gap].join(' · '))
    }
    return [...lines,...others].join('\n')
  }
  function project(frame:State,bounds:MapBounds,metresPerPixel:number) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    const gaps:string[]=[]
    for(const side of ['left','right'] as const) {
      const current=traffic(frame,side)
      markCar(side,current && current.gap.distance<=readingRange ? current.car : undefined,!!current?.incident,bounds,metresPerPixel)
      if(side==='right') {
        // Keep the departing car numbered when the path switches to its follower.
        const cleared=frame.flow && frame.junction==='right' ? frame.traffic.find(car=>
          car!==current?.car && passedPlayerLane(car,frame.x) && Math.abs(car.x-frame.x)<=12) : undefined
        markCar('cleared',cleared,false,bounds,metresPerPixel)
      }
      const trace=current?recordedTrace(current.track.points,frame.tick-current.track.start):{past:[],future:[]}
      drawTrace('junction-'+side,trace,side==='left'?'left-path':'other-path')
      if(current && current.gap.distance<=12) gaps.push(current.gap.path)
    }
    const front=frame.z-carHalfSize.y
    const set=(name:string,d:string)=>document.getElementById('junction-'+name)!.setAttribute('d',d)
    set('gaps',gaps.join(' '))
    set('brake',brakeLine(frame,inputs))
    set('ruler',hasLine && Math.abs(front-lineZ)<=12?'M'+frame.x+' '+front+' V'+lineZ:'')
  }
  function atLateStop(tick:number) {
    if(lateStop && tick>=lateStop.tick && tick<=lateStop.last) return lateStop.message
  }
  return {reading,project,moments,traffic,clearance,atLateStop}
}
