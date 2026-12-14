import { cityReview } from '../content/city-feedback'
import { trafficAct } from '../content/law-reviews'
import type { LessonLanguage } from '../content/lesson-translations'
import { parkingText } from '../content/parking-text'
import { parkingRoads } from '../content/road-scenarios'
import { signName } from '../content/sign-name'
import { discClockTime, roundedDiscMinute, parking, parkingCrosswalkPosition, parkingJunctionPosition, parkingSignAt, type ParkingState } from '../sim/parking'
import type { Session } from '../sim/replay'
import { turnLabels } from './kallio-replay'

// A gap just under five metres must still read as under five in every language.
function gap(distance:number,language:LessonLanguage) {
  return (Math.floor((distance+1e-9)*100)/100).toLocaleString(language)+' m '
}

function clearance(frame:ParkingState,language:LessonLanguage) {
  const copy=parkingText[language]
  const junction=parkingJunctionPosition(frame)
  if (junction) {
    const {side,distance}=junction
    const caption=side==='in' ? copy.inJunction : gap(distance,language)+copy.junctionSide[side]
    return {caption,body:side==='in' ? copy.junctionOverlap : copy.nearest+caption+'.',
      tip:copy.junctionTip,section:'37 § 2 mom. 2 kohta'}
  }
  const crossing=parkingCrosswalkPosition(frame)
  if (crossing) {
    const {side,distance}=crossing
    const caption=side==='on' ? copy.onCrossing : gap(distance,language)+copy.crossingSide[side]
    return {caption,body:side==='on' ? copy.crossingOverlap : copy.nearestParked+caption+'.',
      tip:copy.crossingTip,section:'37 § 2 mom. 1 kohta'}
  }
}

export function parkingFeedback(end:ParkingState,language:LessonLanguage) {
  const copy=parkingText[language],city=cityReview[language]
  const clean=end.outcome==='finished' && !end.events.length
  const title=clean ? city.parkSuccess : city.parkHeading
  const body=clean ? city.parkClear : end.outcome==='timeout' ? city.parkTimeout : city.parkReview
  const prefix=trafficAct.title+', '
  if (end.disc?.arrival!==undefined) {
    const {arrival,shown}=end.disc,rounded=roundedDiscMinute(arrival)
    return {title,body:copy.display(discClockTime(arrival,language),typeof shown==='number' ? discClockTime(shown,language) : undefined),
      tip:copy.allowed(discClockTime(rounded,language),discClockTime(rounded+30,language)),
      source:prefix+'40 § ja liite 3.8, H19'}
  }
  const signed=parkingRoads.get(end.scenarioId)!.signedCurb
  if (signed) {
    const passenger=signed.task==='passenger',sign=parkingSignAt(end)
    return {title:passenger ? (clean ? copy.dropSuccess : copy.dropReview) : title,
      body:end.gear!=='P' ? body : sign ? copy.signedPlace(sign+' · '+signName(sign,language)) : copy.outside,
      tip:passenger ? copy.passengerTip : copy.shoppingTip,source:prefix+'2 § ja liite 3.3, merkit C37 ja C38'}
  }
  const position=clearance(end,language)
  if (position) return {title,body:end.gear==='P' ? position.body : body,tip:position.tip,source:prefix+position.section}
  return {title,body,tip:'',source:parking.source}
}

function discChoice(shown:number|'none',language:LessonLanguage) {
  const copy=parkingText[language]
  return shown==='none' ? copy.none : copy.disc+' '+discClockTime(shown,language)
}

export function parkingMoment(frame:ParkingState,language:LessonLanguage,arrival?:{tick:number,minute:number}) {
  const parts:string[]=[frame.gear]
  const position=clearance(frame,language)
  if (position) parts.push(position.caption)
  const sign=parkingSignAt(frame)
  if (sign) parts.push(sign+' '+signName(sign,language))
  const minute=frame.disc?.arrival ?? (arrival && frame.tick>=arrival.tick ? arrival.minute : undefined)
  if (minute!==undefined) parts.push(parkingText[language].arrived+' '+discClockTime(minute,language))
  if (frame.disc?.shown!==undefined) parts.push(discChoice(frame.disc.shown,language))
  return parts.join(' · ')
}

export function parkingReplay(frames:readonly Session[],checks:{tick:number,label:string}[],language:LessonLanguage) {
  const copy=parkingText[language], labels=new Map<number,string>()
  let arrival:{tick:number,minute:number}|undefined
  const overhead=new Set<number>()
  function add(tick:number,label:string,above=true) {
    if(above) overhead.add(tick)
    const previous=labels.get(tick)
    labels.set(tick,previous ? previous+' · '+label : label)
  }
  for (const {tick,label} of checks) add(tick,label,false)
  for (let i=1;i<frames.length;i++) {
    const before=frames[i-1],frame=frames[i]
    if (before.world!=='parking' || frame.world!=='parking') continue
    const {tick,disc}=frame
    if (frame.signal!==before.signal) add(tick,turnLabels[language].signal[frame.signal],false)
    if (frame.beganTurn && !before.beganTurn) add(tick,copy.turn)
    if (frame.speed<0 && before.speed>=0) add(tick,copy.reverse)
    if (frame.reversedIntoSpace && !before.reversedIntoSpace) add(tick,copy.entered)
    const sign=parkingSignAt(frame)
    if (sign && sign!==parkingSignAt(before)) add(tick,sign+' · '+signName(sign,language))
    if (frame.speed===0 && before.speed!==0) add(tick,copy.stopped)
    if (frame.gear==='P' && before.gear!=='P') {
      const position=clearance(frame,language)
      add(tick,position ? copy.park+' · '+position.caption : copy.park)
      if (disc?.arrival!==undefined) {
        arrival={tick:disc.stoppedAtTick,minute:disc.arrival}
        add(arrival.tick,copy.arrived+' '+discClockTime(arrival.minute,language))
      }
    }
    if (disc?.shown!==undefined && before.disc?.shown===undefined) add(tick,discChoice(disc.shown,language))
  }
  return {heading:copy.checks,overhead,labels:new Map([...labels].sort(([a],[b])=>a-b)),arrival}
}
