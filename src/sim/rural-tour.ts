import ruralTour from '../content/rural-tour.json'
import { examRoadText } from '../content/exam-road-text'
import { ruralTourText } from '../content/rural-tour-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { generatedRoads,ruralRouteIndex } from '../content/generated-exam-roads'
import { measureSteadyDriving, startEconomy, type EconomyDrive } from './economical-driving'
import { thawRoad, trackThaw, type ThawDrive } from './gravel-thaw'
import { roadAlignment } from './road-alignment'
import { roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, indicators, moveVehicle, type DriveFrame, type Input, type Vehicle, type Indicators } from './vehicle'

export {ruralTour}
const {map,spawn,triggers}=ruralTour
const stream=ruralTour.scenarios.standard.traffic[0]
function compileRoad({sections,bends,finishDistance}:{sections:typeof map.sections,bends:typeof map.bends,finishDistance:number}) {
  const pose=roadAlignment(bends,finishDistance)
  const trafficTimes:number[]=[0]
  const speeds=sections.map(s=>Math.min(stream.speed,.94*s.limit/3.6))
  for(let i=1;i<sections.length;i++) trafficTimes.push(trafficTimes[i-1]+(sections[i].at-sections[i-1].at)/speeds[i-1])
  function sectionAt(distance:number) {
    let i=sections.length-1
    while(i && distance<sections[i].at) i--
    return i
  }
  function travelTime(at:number) {
    const i=sectionAt(at)
    return trafficTimes[i]+(at-sections[i].at)/speeds[i]
  }
  function trafficAt(time:number) {
    let i=trafficTimes.length-1
    while(i && time<trafficTimes[i]) i--
    const at=sections[i].at+(time-trafficTimes[i])*speeds[i]
    const car=pose(at,-map.width/4)
    return {...car,heading:car.heading+Math.PI,at,speed:speeds[i],time}
  }
  return {pose,sectionAt,sections,trafficTimes,speeds,travelTime,trafficAt,finishDistance}
}
const original=compileRoad({...map,finishDistance:triggers.finishDistance})
const village=ruralTour.scenarios.economy
const villageRoad=compileRoad({...village.economy,bends:[]})
const gravelRoad=compileRoad({...thawRoad,bends:[]})
const generated=generatedRoads.map(compileRoad)
export const {pose:ruralPose,sectionAt:ruralSection}=original
export function ruralRoad(s:Pick<RuralTourState,'routeIndex'|'economy'|'thaw'>) {
  if (s.thaw) return gravelRoad
  if (s.economy) return villageRoad
  return s.routeIndex===undefined ? original : generated[s.routeIndex]
}
export function ruralTraffic(s:Pick<RuralTourState,'distance'|'tick'|'trafficPhase'|'routeIndex'|'economy'|'thaw'>,range:number) {
  if (s.economy || s.thaw) return []
  const {travelTime,trafficAt}=ruralRoad(s)
  const earliest=travelTime(s.distance-range), latest=travelTime(s.distance+range)
  const base=s.trafficPhase-s.tick/HZ
  const cars=[]
  for(let time=base+Math.ceil((earliest-base)/stream.spacingSeconds)*stream.spacingSeconds;time<=latest;time+=stream.spacingSeconds) {
    cars.push(trafficAt(time))
  }
  return cars
}
type Rule=keyof typeof ruralTour.rules
export interface RuralTourState extends DriveFrame,Vehicle,Indicators {
  world:'rural-tour'
  scenarioId:string
  distance:number
  thaw?:ThawDrive
  economy?:EconomyDrive
  routeIndex?:number
  trafficPhase:number
  overLimitTicks:number
  events:ReadonlyArray<{rule:Rule,section:number,tick:number,patch?:number}>
}
export function startRuralTour(seed:number,scenarioId=ruralTour.scenarios.standard.id):RuralTourState {
  const route=scenarioId===ruralTour.scenarios.thaw.id ? {thaw:{patch:null,wheels:0,wheelMask:0,entries:[]}} : scenarioId===village.id ? {economy:startEconomy(spawn.speed)} : scenarioId===ruralTour.scenarios.generated.id ? {routeIndex:ruralRouteIndex(seed)} : {}
  return {...route,...ruralRoad(route).pose(0,spawn.x),world:'rural-tour',scenarioId,distance:0,speed:route.thaw ? thawRoad.entrySpeed : spawn.speed,
    trafficPhase:((Math.imul(seed,1664525)+1013904223)>>>0)/2**32*stream.spacingSeconds,tick:0,gaze:'forward',gear:'D',
    signal:'off',cancellationArmed:false,pedal:0,brake:0,steering:0,overLimitTicks:0,events:[],eventTick:null,outcome:'driving'}
}
// Converting 60 / 3.6 back to km/h rounds above 60. Compare the
// unrounded simulation speed directly, including on the sign frame.
export function exceedsRuralSpeed(speed:number,limit:number) {
  return Math.abs(speed)>limit/3.6
}
export function ruralPosition(car:Pick<Vehicle,'heading'|'x'|'z'>,distance:number,road:ReturnType<typeof ruralPose>) {
  const angle=car.heading-road.heading
  const side=(car.x-road.x)*Math.cos(road.heading)+(car.z-road.z)*Math.sin(road.heading)
  const halfWidth=.9*Math.abs(Math.cos(angle))+2.2*Math.abs(Math.sin(angle))
  return {angle,side,halfWidth,front:distance+2.2*Math.cos(angle)}
}
export function ruralMeeting(distance:number,speed:number,angle:number,actor:{at:number,speed:number}) {
  const clear=actor.at-distance-4.4
  const closing=actor.speed+Math.max(0,speed*Math.cos(angle))
  return {clear,closing,imminent:clear>=0 && clear<1.6*closing}
}
export function stepRuralTour(s:RuralTourState,input:Input):RuralTourState {
  if(s.outcome!=='driving') return s
  const {pose:ruralPose,sectionAt:ruralSection,sections,finishDistance}=ruralRoad(s)
  const fraction = s.thaw ? s.thaw.wheels/4 : 0
  const grip = s.thaw ? thawRoad.firmGrip + fraction*(thawRoad.softGrip-thawRoad.firmGrip) : 8
  const car=moveVehicle(s,input,7.2,29,grip,s.thaw ? .65+fraction*1.6 : undefined), tick=s.tick+1
  // Project the car onto the local road tangent to measure progress through bends.
  const prev=ruralPose(s.distance)
  const distance=s.distance+(car.x-prev.x)*Math.sin(prev.heading)-(car.z-prev.z)*Math.cos(prev.heading)
  const {angle,side,halfWidth,front}=ruralPosition(car,distance,ruralPose(distance))
  const section=ruralSection(front)
  const overLimitTicks=exceedsRuralSpeed(car.speed,sections[section].limit) ? s.overLimitTicks+1 : 0
  let events=s.events, outcome:RuralTourState['outcome']='driving'
  function record(rule:Rule,patch?:number) {
    if(!events.some(e=>e.rule===rule && e.section===section && e.patch===patch))
      events=[...events,{rule,section,tick,...(patch!==undefined && {patch})}]
  }
  const thaw=s.thaw && trackThaw(s.thaw,car,tick)
  if(thaw && thaw.patch!==null && exceedsRuralSpeed(car.speed,thawRoad.targetKmh)) record('roughSpeed',thaw.patch)
  let economy=s.economy
  if(economy) {
    if(front<=village.economy.steadyEnd) {
      const inLane=side-halfWidth>=0 && side+halfWidth<=map.width/2
      const eligible=inLane && Math.abs(angle)<.12 && !input.parkingBrake && overLimitTicks===0 && s.overLimitTicks===0
      const measured=measureSteadyDriving(economy,s,car,tick,eligible)
      if(measured.cycles>economy.cycles) events=[...events,{rule:'speedCycle',section,tick}]
      economy=measured
    } else if(economy.pending) economy={...economy,pending:null}
    if(section===1 && !economy.limitEntry) {
      economy={...economy,limitEntry:{tick,speed:car.speed}}
      if(overLimitTicks) record('limit')
    }
  }
  if(overLimitTicks>=HZ) record('limit')
  if(s.thaw ? side-halfWidth<0 : side<0) record('lane')
  if(side-halfWidth<0) for(const actor of ruralTraffic({...s,distance,tick},65)) {
    if(roadUserContact(car,actor.x,actor.z,'car',2,actor.heading)) {record('contact');outcome='collision';break}
    if(side-halfWidth < -map.width/4+.9 && ruralMeeting(distance,car.speed,angle,actor).imminent) {
      record('conflict');outcome='danger';break
    }
  }
  if(outcome==='driving'){
    if(Math.abs(side)+halfWidth>map.width/2 || distance < -8) {record('edge');outcome='off-route'}
    else if(distance>=finishDistance) outcome='finished'
    else if(tick>=HZ*(economy || thaw ? 180 : triggers.timeLimitSeconds)) outcome='timeout'
  }
  return {...s,...car,...(thaw && {thaw}),...(economy && {economy}),...indicators(s,input.signal,car.steering),distance,tick,events,overLimitTicks,outcome,
    gaze:gazeTarget(input),eventTick:events[0]?.tick??null}
}
export function ruralVoiceCue(s:RuralTourState):keyof typeof ruralTour.voice | undefined {
  if(s.economy || s.thaw) return
  const {finishDistance,sections,sectionAt}=ruralRoad(s)
  if(s.distance<95) return 'harjuntie'
  if(finishDistance-s.distance<160) return 'jarvitie'
  const i=sectionAt(s.distance), section=sections[i]
  if(i && section.limit<80 && sections[i-1].limit===80 && s.distance-section.at<100) return 'kyla'
}
export function ruralTourCue(s:RuralTourState, language:LessonLanguage = 'fi') {
  const text=ruralTourText[language]
  if(s.thaw) {
    if(s.thaw.patch!==null) return text.patches[s.thaw.patch]+' '+text.contact
    const index=thawRoad.patches.findIndex(p=>p.at+p.halfLength>s.distance-2.2)
    if(index<0) return text.clear
    const next=thawRoad.patches[index]
    const metres=Math.max(0,Math.ceil(next.at-next.halfLength-s.distance-2.2))
    return text.patches[index]+' · '+metres+' m. '+text.approach
  }
  if(s.economy) {
    const sign=villageRoad.sections[1]
    if(s.distance+2.2<village.economy.steadyEnd) return text.straight
    if(!s.economy.limitEntry) return text.sign(sign.limit,Math.max(0,Math.ceil(sign.at-s.distance-2.2)))
    return text.finish(Math.max(0,Math.ceil(villageRoad.finishDistance-s.distance)))
  }
  const cue=ruralVoiceCue(s), copy=examRoadText[language]
  return (cue ? copy.rural[cue] : copy.continueRural)+' '+copy.remaining+' '+(Math.max(0,ruralRoad(s).finishDistance-s.distance)/1000).toLocaleString(language,{maximumFractionDigits:1})+' km.'
}
