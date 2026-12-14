import {clearanceReading,junctionFeedback} from '../content/junction-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import {junctionNetwork} from '../content/road-scenarios'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {carHalfSize} from '../sim/collisions'
import {lineZ,stopTolerance,type State} from '../sim/intersection'
import type {CrossCar} from '../sim/junction-flow'
import type {Session} from '../sim/replay'
import type {Input} from '../sim/vehicle'
import {approachingCar} from './junction-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {brakeLine,startedBraking} from './replay-brake'

const labels={
  fi:{brake:'Oma jarrutus',early:'Pysähdys ennen harjoituksen pysähtymisaluetta',line:'Viivalle',past:'Viivan yli',entry:'Risteykseen',car:'Auto'},
  sv:{brake:'Din inbromsning',early:'Stopp före övningens stoppområde',line:'Till linjen',past:'Förbi linjen',entry:'Till korsningen',car:'Bil'},
  en:{brake:'Your braking',early:'Stopped short of the practice zone',line:'To stop line',past:'Past stop line',entry:'To junction',car:'Car'},
}

export function replayUnits(language:LessonLanguage) {
  const format=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  const distance=(m:number)=>m<=0?'0 cm':m<.01?'<1 cm':m<1?Math.round(m*100)+' cm':format.format(m)+' m'
  const speed=(v:number)=>(v>0 && v*3.6<.1?'<'+format.format(.1):format.format(v*3.6))+' km/h'
  return {distance,speed}
}

// In these straight junctions the vehicle footprints are perpendicular.
// Measure between their closest edges, including when one axis overlaps.
export function junctionGap(frame:State,car:CrossCar) {
  const axis=(a:number,b:number,ha:number,hb:number)=>{
    if(a+ha<b-hb) return [a+ha,b-hb]
    if(b+hb<a-ha) return [a-ha,b+hb]
    const mid=(Math.max(a-ha,b-hb)+Math.min(a+ha,b+hb))/2
    return [mid,mid]
  }
  const [x,u]=axis(frame.x,car.x,carHalfSize.x,carHalfSize.y)
  const [z,v]=axis(frame.z,car.z,carHalfSize.y,carHalfSize.x)
  return {distance:Math.hypot(u-x,v-z),path:x===u && z===v?'':'M'+x+' '+z+' L'+u+' '+v}
}

type Side='left'|'right'
export function junctionMeasurements(frames:readonly Session[],inputs:readonly Input[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='street') return
  const stop=end.junction==='stop',edge=stop?lineZ:junctionNetwork.entryZ
  const copy=sharedStreetReplayText[language],text=labels[language],feedback=junctionFeedback[language]
  const {distance,speed}=replayUnits(language)
  const own:Position[]=[],tracks=new Map<number,{start:number,points:Position[]}>()
  const moments:{key:string,tick:number,label:string}[]=[]
  const selected=new Map<number,number>()
  for(const event of end.events) {
    if(event.actor===undefined) continue
    selected.set(event.tick,event.actor)
    // The grader confirms the minimum only once the gap starts increasing.
    if(event.rule==='nearMiss' && event.closePass) {
      selected.set(event.tick-1,event.actor)
      const label=[copy.closest,event.side && feedback[event.side],clearanceReading(event.closePass,language)].filter(Boolean).join(' · ')
      moments.push({tick:event.tick-1,key:'closest-'+event.actor,label})
    }
  }
  let braked=false,previous:State|undefined
  for(const frame of frames) {
    if(frame.world!=='street' || previous?.tick===frame.tick) continue
    const {x,z,tick,traffic}=frame
    own.push({x,z})
    for(const [index,car] of traffic.entries()) {
      // Render slots and array indices are reused in busy traffic. A flow ID
      // follows one car from insertion to removal. Fixed scenarios use indices.
      const id=car.id ?? index
      let track=tracks.get(id)
      if(!track) {
        track={start:tick,points:[]}
        tracks.set(id,track)
      }
      track.points.push({x:car.x,z:car.z})
    }
    const remaining=z-carHalfSize.y-edge
    if(!braked && startedBraking(inputs,tick)) {
      braked=true
      moments.push({key:'own-brake',tick,label:text.brake+' · '+speed(previous?.speed ?? frame.speed)})
    }
    if(stop && previous && previous.speed>0 && frame.speed===0 && z-carHalfSize.y>lineZ+stopTolerance)
      moments.push({key:'short-'+tick,tick,label:text.early+' · '+distance(remaining)})
    previous=frame
  }

  function traffic(frame:State,side:Side) {
    const priority=selected.get(frame.tick)
    const involved=frame.traffic.find((car,i)=>(car.id ?? i)===priority && (car.direction===1?'left':'right')===side)
    const departing=frame.traffic.find(car=>car.direction===(side==='right'?-1:1) && Math.abs(car.x-frame.x)<=12)
    const car=involved ?? approachingCar(frame,side) ?? departing
    if(!car) return
    const track=tracks.get(car.id ?? frame.traffic.indexOf(car))!
    return {car,track,gap:junctionGap(frame,car)}
  }

  function reading(frame:State) {
    const remaining=frame.z-carHalfSize.y-edge
    const lines=[copy.own+' · '+speed(frame.speed)]
    if(remaining>=0) lines.push((stop?text.line:text.entry)+' '+distance(remaining))
    else if(stop && remaining>=-5) lines.push(text.past+' '+distance(-remaining))
    for(const side of ['left','right'] as const) {
      const current=traffic(frame,side)
      if(!current || current.gap.distance>45) continue
      lines.push([text.car+' '+feedback[side],speed(current.car.speed),copy.gap+' '+distance(current.gap.distance)].join(' · '))
    }
    return lines.join('\n')
  }
  function project(frame:State) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    const gaps:string[]=[]
    for(const side of ['left','right'] as const) {
      const current=traffic(frame,side)
      const trace=current?recordedTrace(current.track.points,frame.tick-current.track.start):{past:[],future:[]}
      drawTrace('junction-'+side,trace,side==='left'?'left-path':'other-path')
      if(current && current.gap.distance<=12) gaps.push(current.gap.path)
    }
    const front=frame.z-carHalfSize.y
    const set=(name:string,d:string)=>document.getElementById('junction-'+name)!.setAttribute('d',d)
    set('gaps',gaps.join(' '))
    set('brake',brakeLine(frame,inputs))
    set('ruler',stop && Math.abs(front-edge)<=12?'M'+frame.x+' '+front+' V'+edge:'')
  }
  return {reading,project,moments,traffic}
}
