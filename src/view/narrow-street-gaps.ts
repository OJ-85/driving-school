import {narrowRoad} from '../content/road-scenarios'
import {carHalfSize} from '../sim/collisions'
import type {NarrowStreetState} from '../sim/narrow-street'
import {nearbyGap} from './nearby-gap'

type ParkedGap=NonNullable<ReturnType<typeof nearbyGap>> & {index:number}

// At a recorded finding, keep the same car as the assessment. While
// scrubbing between events, follow the nearest parked car within 10 m.
export function narrowGaps(frame:NarrowStreetState,events=frame.events) {
  const at=events.filter(e=>e.tick===frame.tick)
  const selected=at.find(e=>e.parkedIndex!==undefined)
  const oncoming=nearbyGap(frame,{x:frame.oncomingX,z:frame.oncomingZ,heading:Math.PI},
    'car',at.some(e=>e.rule==='oncoming'))
  // Match the saved physics sample exactly even at rounding boundaries.
  const meeting=at.find(e=>e.rule==='meetingSpace')?.closePass
  if(oncoming && meeting) oncoming.distance=meeting.gap
  let parked:ParkedGap|undefined
  for(const [index,car] of narrowRoad.parked.entries()) {
    if(selected && index!==selected.parkedIndex) continue
    const gap=nearbyGap(frame,{x:car.x,z:car.z,heading:0},'car',
      selected?.rule==='parked')
    if(gap && (!parked || gap.distance<parked.distance)) parked={...gap,index,distance:selected?.closePass?.gap ?? gap.distance}
  }
  return {parked,oncoming}
}

const el=(id:string)=>document.getElementById(id)!

export function projectNarrowGaps({parked,oncoming}:ReturnType<typeof narrowGaps>,metresPerPixel:number,distance:(m:number)=>string) {
  el('narrow-oncoming-gap').setAttribute('d',oncoming?.path ?? '')
  el('narrow-parked-gap').setAttribute('d',parked?.path ?? '')
  el('narrow-parked').setAttribute('display',parked ? 'inline' : 'none')
  if(!parked) return
  const {x,z}=narrowRoad.parked[parked.index]
  const body=el('narrow-parked-body')
  body.setAttribute('x',String(x-carHalfSize.x))
  body.setAttribute('y',String(z-carHalfSize.y))
  body.setAttribute('width',String(2*carHalfSize.x))
  body.setAttribute('height',String(2*carHalfSize.y))
  // A centimetre-sized gap can be smaller than one pixel in the overhead view.
  // Keep the number and measurement legible beside the car at every zoom.
  el('narrow-parked-badge').setAttribute('transform',`translate(${x+carHalfSize.x} ${z}) scale(${metresPerPixel})`)
  el('narrow-parked-number').textContent=String(parked.index+1)
  el('narrow-parked-distance').textContent=distance(parked.distance)
}
