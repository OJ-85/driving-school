import ruralTour from '../content/rural-tour.json'
import type { LessonLanguage } from '../content/lesson-translations'
import { ruralTourText } from '../content/rural-tour-text'
import { axlePositions, bodyPoint, halfWheelTrack, type Pose } from './vehicle'

export const thawRoad = ruralTour.scenarios.thaw.thaw
type Patch = typeof thawRoad.patches[number]
export const thawWheels = axlePositions.flatMap((axle, row) => [-halfWheelTrack, halfWheelTrack].map((side, column) => ({
  axle, side, bit: 1 << (row * 2 + column),
  index:row*2+column,
})))

export function thawWheelNames(mask:number, language:LessonLanguage='fi') {
  return thawWheels.filter(wheel => mask & wheel.bit).map(wheel => ruralTourText[language].wheels[wheel.index]).join(', ')
}

export interface ThawDrive {
  patch:number | null
  wheels:number
  wheelMask:number
  entries:ReadonlyArray<{index:number,tick:number,speed:number,wheelMask:number}>
}

// Soratie runs due north. Chainage is -z and the side offset is measured from its centre.
export function thawOutline(p:Patch) {
  return Array.from({length:48},(_,i) => {
    const angle = 2*Math.PI*i/48
    return {x:p.side+p.halfWidth*Math.cos(angle),z:-p.at+p.halfLength*Math.sin(angle)}
  })
}

export function thawContact(car:Pose) {
  for (const [index,p] of thawRoad.patches.entries()) {
    if (Math.abs(-car.z-p.at)>p.halfLength+2) continue
    let count = 0, wheelMask = 0
    for (const {axle,side,bit} of thawWheels) {
      const wheel = bodyPoint(car,side,axle)
      if (((wheel.x-p.side)/p.halfWidth)**2 + ((-wheel.z-p.at)/p.halfLength)**2 <= 1) {
        count++
        wheelMask |= bit
      }
    }
    if (count) return {patch:index,wheels:count,wheelMask}
  }
  return {patch:null,wheels:0,wheelMask:0}
}

export function trackThaw(previous:ThawDrive,car:Pose & {speed:number},tick:number):ThawDrive {
  const {patch,wheels,wheelMask} = thawContact(car)
  if (patch===previous.patch && wheelMask===previous.wheelMask) return previous
  let entries=previous.entries
  if (patch!==null && !entries.some(e => e.index===patch)) entries=[...entries,{index:patch,tick,speed:car.speed,wheelMask}]
  return {patch,wheels,wheelMask,entries}
}
