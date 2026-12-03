import ruralTour from '../content/rural-tour.json'
import { roadAlignment } from './road-alignment'
import { roadUserContact } from './collisions'
import { gazeTarget } from './observation'
import { HZ, indicators, moveVehicle, type DriveFrame, type Input, type Vehicle, type Indicators } from './vehicle'

export {ruralTour}
const {map,spawn,triggers}=ruralTour
export const ruralPose=roadAlignment(map.bends,triggers.finishDistance)
const stream=ruralTour.scenarios.standard.traffic[0]
const trafficTimes:number[]=[0]
const speeds=map.sections.map(s=>Math.min(stream.speed,.94*s.limit/3.6))
for(let i=1;i<map.sections.length;i++) trafficTimes.push(trafficTimes[i-1]+(map.sections[i].at-map.sections[i-1].at)/speeds[i-1])
export function ruralSection(distance:number) {
  let i=map.sections.length-1
  while(i && distance<map.sections[i].at) i--
  return i
}
function travelTime(at:number) {
  const i=ruralSection(at)
  return trafficTimes[i]+(at-map.sections[i].at)/speeds[i]
}
export function ruralTraffic(s:Pick<RuralTourState,'distance'|'tick'|'trafficPhase'>,range:number) {
  const earliest=travelTime(s.distance-range), latest=travelTime(s.distance+range)
  const base=s.trafficPhase-s.tick/HZ
  const cars=[]
  for(let time=base+Math.ceil((earliest-base)/stream.spacingSeconds)*stream.spacingSeconds;time<=latest;time+=stream.spacingSeconds) {
    let i=trafficTimes.length-1
    while(i && time<trafficTimes[i]) i--
    const at=map.sections[i].at+(time-trafficTimes[i])*speeds[i]
    const pose=ruralPose(at,-map.width/4)
    cars.push({...pose,heading:pose.heading+Math.PI,at,speed:speeds[i]})
  }
  return cars
}
type Rule=keyof typeof ruralTour.rules
export interface RuralTourState extends DriveFrame,Vehicle,Indicators {
  world:'rural-tour'
  scenarioId:string
  distance:number
  trafficPhase:number
  overLimitTicks:number
  events:ReadonlyArray<{rule:Rule,section:number,tick:number}>
}
export function startRuralTour(seed:number):RuralTourState {
  return {...ruralPose(0,spawn.x),world:'rural-tour',scenarioId:ruralTour.scenarios.standard.id,distance:0,speed:spawn.speed,
    trafficPhase:((Math.imul(seed,1664525)+1013904223)>>>0)/2**32*stream.spacingSeconds,tick:0,gaze:'forward',gear:'D',
    signal:'off',cancellationArmed:false,pedal:0,brake:0,steering:0,overLimitTicks:0,events:[],eventTick:null,outcome:'driving'}
}
export function stepRuralTour(s:RuralTourState,input:Input):RuralTourState {
  if(s.outcome!=='driving') return s
  const car=moveVehicle(s,input,7.2,29,8), tick=s.tick+1
  // Project the car onto the local road tangent to measure progress through bends.
  const prev=ruralPose(s.distance)
  const distance=s.distance+(car.x-prev.x)*Math.sin(prev.heading)-(car.z-prev.z)*Math.cos(prev.heading)
  const road=ruralPose(distance), angle=car.heading-road.heading
  const side=(car.x-road.x)*Math.cos(road.heading)+(car.z-road.z)*Math.sin(road.heading)
  const halfWidth=.9*Math.abs(Math.cos(angle))+2.2*Math.abs(Math.sin(angle))
  const section=ruralSection(distance+2.2*Math.cos(angle))
  const overLimitTicks=car.speed*3.6>map.sections[section].limit ? s.overLimitTicks+1 : 0
  let events=s.events, outcome:RuralTourState['outcome']='driving'
  function record(rule:Rule) {
    if(!events.some(e=>e.rule===rule && e.section===section)) events=[...events,{rule,section,tick}]
  }
  if(overLimitTicks>=HZ) record('limit')
  if(side<0) record('lane')
  if(side-halfWidth<0) for(const actor of ruralTraffic({distance,tick,trafficPhase:s.trafficPhase},65)) {
    if(roadUserContact(car,actor.x,actor.z,'car',2,actor.heading)) {record('contact');outcome='collision';break}
    const clear=actor.at-distance-4.4
    if(side-halfWidth < -map.width/4+.9 && clear>=0 && clear<1.6*(actor.speed+Math.max(0,car.speed*Math.cos(angle)))) {
      record('conflict');outcome='danger';break
    }
  }
  if(outcome==='driving'){
    if(Math.abs(side)+halfWidth>map.width/2 || distance < -8) {record('edge');outcome='off-route'}
    else if(distance>=triggers.finishDistance) outcome='finished'
    else if(tick>=HZ*triggers.timeLimitSeconds) outcome='timeout'
  }
  return {...s,...car,...indicators(s,input.signal,car.steering),distance,tick,events,overLimitTicks,outcome,
    gaze:gazeTarget(input),eventTick:events[0]?.tick??null}
}
export function ruralVoiceCue(s:RuralTourState):keyof typeof ruralTour.voice | undefined {
  if(s.distance<95) return 'harjuntie'
  if(triggers.finishDistance-s.distance<160) return 'jarvitie'
  const i=ruralSection(s.distance), section=map.sections[i]
  if(i && section.limit<80 && map.sections[i-1].limit===80 && s.distance-section.at<100) return 'kyla'
}
export function ruralTourCue(s:RuralTourState) {
  const cue=ruralVoiceCue(s)
  return (cue ? ruralTour.voice[cue] : 'Jatka maantietä Järvitielle.')+' Osuutta jäljellä '+(Math.max(0,triggers.finishDistance-s.distance)/1000).toLocaleString('fi',{maximumFractionDigits:1})+' km.'
}
