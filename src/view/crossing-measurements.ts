import {clearanceReading} from '../content/junction-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import {crossingRoad} from '../content/road-scenarios'
import {axleOnPatch,seasonalPatches} from '../content/seasonal-crossing'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {carHalfSize,pedestrianRadius} from '../sim/collisions'
import {crossingEdge,vanFront,type CrossingState} from '../sim/crossing'
import type {Session} from '../sim/replay'
import {axlePositions,halfWheelTrack,HZ,type Input} from '../sim/vehicle'
import type {CrossingReplay} from './crossing-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {brakeLine} from './replay-brake'
import {replayUnits} from './replay-units'

const labels={
  fi:{edge:'Suojatielle',van:'Pakettiauton keulaan',beyond:'Keulan ohi',brake:'Jarrutus',child:'Lapsi',
    frontOn:'Eturenkaat liukkaalla',
    before:'s ennen',after:'s jälkeen',simultaneous:'samaan aikaan',run:'Lapsen lähtö',visible:'Näkyvyyden palautuminen',kerb:'Ajoradalle astuminen'},
  sv:{edge:'Till övergångsstället',van:'Till skåpbilens front',beyond:'Förbi fronten',brake:'Inbromsning',child:'Barn',
    frontOn:'Framdäcken på halt underlag',
    before:'s före',after:'s efter',simultaneous:'samtidigt',run:'Barnet började springa',visible:'Fri sikt igen',kerb:'Steget ut på körbanan'},
  en:{edge:'To crossing',van:'To front of van',beyond:'Past van front',brake:'Braking',child:'Child',
    frontOn:'Front tyres on patch',
    before:'s before',after:'s after',simultaneous:'at the same time',run:'Child started running',visible:'View cleared',kerb:'Step onto road'},
}

// Nearest point of the car outline to the pedestrian's circular footprint.
// The simulation constrains the car to a straight lane in this exercise.
export function crossingGap(frame:CrossingState) {
  const x=frame.walkerX,z=crossingRoad.centerZ
  const dx=x-frame.x,dz=z-frame.z
  const u=frame.x+Math.max(-carHalfSize.x,Math.min(carHalfSize.x,dx))
  const v=frame.z+Math.max(-carHalfSize.y,Math.min(carHalfSize.y,dz))
  const length=Math.hypot(x-u,z-v)
  const gap=Math.max(0,length-pedestrianRadius)
  if(gap===0) return {gap,path:''}
  return {gap,path:'M'+u+' '+v+' L'+(u+(x-u)*gap/length)+' '+(v+(z-v)*gap/length)}
}

export function crossingMeasurements(frames:readonly Session[],inputs:readonly Input[],guide:CrossingReplay,language:LessonLanguage,exampleCar?:string) {
  const text=labels[language],copy=sharedStreetReplayText[language]
  const {distance,speed}=replayUnits(language)
  const own:Position[]=[],walker:Position[]=[]
  for(const frame of frames) {
    if(frame.world!=='crossing' || frame.tick<own.length) continue
    own.push({x:frame.x,z:frame.z})
    walker.push({x:frame.walkerX,z:crossingRoad.centerZ})
  }
  const end=frames.at(-1)
  const pass=end?.world==='crossing'?end.events.find(e=>e.rule==='nearMiss'):undefined
  // The simulator measures the prior gap and confirms it when the two separate.
  const closest=pass?.closePass ? {key:'closest',tick:pass.tick-1,label:copy.closest+' · '+clearanceReading(pass.closePass,language)} : undefined
  const brake=guide.timeline.find(m=>m.key==='brake')?.tick
  const cues:('run'|'visible'|'kerb'|'frontOn')[]=[guide.child?'run':guide.van?'visible':'kerb']
  if(guide.season) cues.push('frontOn')
  const comparisons=cues.flatMap(cue=>{
    const reference=guide.timeline.find(m=>m.key===cue)?.tick
    if(brake===undefined || reference===undefined) return []
    const elapsed=(Math.abs(brake-reference)/HZ).toLocaleString(language,{maximumFractionDigits:2})
    const timing=brake===reference ? text.simultaneous : elapsed+' '+(brake<reference?text.before:text.after)
    return [{reference,label:text[cue]+' · '+text.brake+' '+timing}]
  })
  function reading(frame:CrossingState) {
    const {tick,z,walkerX}=frame
    const front=z-carHalfSize.y
    const moving=frame.runStartedAt!==null && !frame.waitingForCar && walkerX>crossingRoad.endX
    const lines=[(exampleCar ?? copy.own)+' · '+speed(frame.speed,crossingRoad.lane.street.limit)]
    if(front>=crossingEdge) lines.push(text.edge+' '+distance(front-crossingEdge))
    if(guide.van && front>=crossingRoad.centerZ)
      lines.push((front>=vanFront?text.van:text.beyond)+' '+distance(Math.abs(front-vanFront)))
    const actor=guide.child?text.child:copy.walker
    lines.push([actor,speed(moving?frame.walkSpeed:0),copy.gap+' '+distance(crossingGap(frame).gap)].join(' · '))
    for(const {reference,label} of comparisons) if(tick===reference || tick===brake) lines.push(label)
    return lines.join('\n')
  }
  function project(frame:CrossingState) {
    drawTrace('own',recordedTrace(own,frame.tick),'own-path')
    const waiting=frame.runStartedAt===null
    drawTrace('pedestrian',waiting?{past:[],future:[]}:recordedTrace(walker,frame.tick,1.15),'pedestrian-path')
    const set=(name:string,d:string)=>document.getElementById('crossing-'+name)!.setAttribute('d',d)
    const front=frame.z-carHalfSize.y
    set('brake',brakeLine(frame,inputs))
    let patch='',tyres=''
    if(frame.season) {
      const {startZ,endZ}=seasonalPatches[frame.season]
      patch=`M0 ${startZ} H${crossingRoad.open.right} V${endZ} H0 Z`
      for(const offset of axlePositions) {
        const z=frame.z+offset
        if(!axleOnPatch(frame.season,z)) continue
        for(const x of [frame.x-halfWheelTrack,frame.x+halfWheelTrack]) {
          tyres+=`M${x-.22} ${z-.39} h.44 v.78 h-.44 Z`
        }
      }
    }
    set('patch',patch)
    set('tyres',tyres)
    // Keep the ruler beside the recorded path and clear of the driver's sightline.
    const rulerX=frame.x-carHalfSize.x-.42
    set('ruler',front>=crossingEdge?'M'+rulerX+' '+front+' V'+crossingEdge+' h.36 M'+rulerX+' '+front+' h.36':'')
    const {gap,path}=crossingGap(frame)
    set('gap',gap<4?path:'')
  }
  return {reading,project,closest}
}
