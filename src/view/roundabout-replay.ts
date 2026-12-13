import type {Session} from '../sim/replay'
import type {RoundaboutState} from '../sim/roundabout'
import {circulatingPose} from '../sim/roundabout-road'
import {HZ} from '../sim/vehicle'

type Rule=RoundaboutState['events'][number]['rule']
type Action='lookLeft'|'brake'|'entry'|'first'|'second'|'leave'|'indicate'|
  'mirror'|'shoulder'|'change'|'outer'|'returned'|'laneSignal'
type Moment={key:Action|Rule,tick:number}
type Position={x:number,z:number}

export function roundaboutReplay(frames:readonly Session[]) {
  const end=frames.at(-1)
  if(end?.world!=='roundabout') return
  const timeline:Moment[]=[]
  // Store position samples only. Playback can release the full reconstructed states.
  const own:Position[]=[], traffic:Position[]=[]
  let previous:RoundaboutState|undefined
  let looked=false,braked=false
  function mark(key:Moment['key'],tick:number) {
    timeline.push({key,tick})
  }
  function checks(dual:RoundaboutState['dual']) {
    if(!dual) return
    if(dual.mirrorAt!==null) mark('mirror',dual.mirrorAt)
    if(dual.shoulderAt!==null) mark('shoulder',dual.shoulderAt)
  }
  for(const frame of frames) {
    if(frame.world!=='roundabout' || previous?.tick===frame.tick) continue
    const {tick,phase,dual,x,z}=frame
    own[tick]={x,z}
    traffic[tick]=circulatingPose(frame.trafficDistance,frame.scenarioId)
    if(previous) {
      if(!looked && phase==='approach' && frame.gaze==='left') {
        mark('lookLeft',tick)
        looked=true
      }
      if(!braked && frame.brake>0) {
        mark('brake',tick)
        braked=true
      }
      if(phase!==previous.phase) {
        if(phase==='ring') mark('entry',tick)
        if(phase==='past-first') mark('first',tick)
        if(phase==='past-second') mark('second',tick)
        if(phase==='exit') mark('leave',tick)
      }
      if(frame.signal==='right' && previous.signal!=='right') {
        mark(dual && dual.outerAt===null && !dual.exiting ? 'laneSignal' : 'indicate',tick)
      }
      if(dual && previous.dual) {
        if(dual.changeAt===tick) {
          // The simulation evaluates the last two observations BEFORE the lane boundary.
          checks(previous.dual)
          mark('change',tick)
        }
        if(dual.outerAt===tick) mark('outer',tick)
        if((previous.dual.changing || previous.dual.outerAt!==null) && !dual.changing && dual.outerAt===null) {
          mark('returned',tick)
        }
      }
    }
    previous=frame
  }
  if(end.dual && !end.dual.changing && end.dual.outerAt===null) checks(end.dual)
  // A closest pass is confirmed later than its timestamp. Use the complete event log.
  for(const {rule,tick} of end.events) mark(rule,tick)
  timeline.sort((a,b)=>a.tick-b.tick)
  return {timeline,own,traffic}
}

// Sample a short window on either side of the cursor. The line stops at the last
// recorded point even on contact, a wrong exit or an incomplete lap.
export function recordedTrace(points:readonly Position[],tick:number) {
  function segment(direction:1|-1) {
    const start=points[tick], result:Position[]=[]
    const limit=Math.min(4*HZ,direction===1 ? points.length-1-tick : tick)
    for(let i=0;i<limit;) {
      i=Math.min(i+4,limit)
      const point=points[tick+i*direction]
      if(Math.hypot(point.x-start.x,point.z-start.z)<2.7) continue
      const last=result.at(-1)
      if(!last || Math.hypot(point.x-last.x,point.z-last.z)>.05) result.push(point)
    }
    return result
  }
  return {past:segment(-1).reverse(),future:segment(1)}
}
