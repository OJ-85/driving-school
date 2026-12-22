import type {Session} from '../sim/replay'
import type {RoundaboutState} from '../sim/roundabout'
import {circulatingAtEntry,circulatingPose} from '../sim/roundabout-road'
import type {Position} from './recorded-trace'

type Rule=RoundaboutState['events'][number]['rule']
type Action='lookLeft'|'lastLook'|'firstMirror'|'brake'|'passing'|'passed'|'entry'|'first'|'second'|'leave'|'indicate'|
  'indicatorOff'|'oppositeIndicator'|'mirror'|'shoulder'|'change'|'outer'|'returned'|'laneSignal'
type Moment={key:Action|Rule,tick:number}

export function roundaboutReplay(frames:readonly Session[]) {
  const end=frames.at(-1)
  if(end?.world!=='roundabout') return
  const timeline:Moment[]=[]
  // Store position samples only. Playback can release the full reconstructed states.
  const own:Position[]=[], traffic:Position[]=[]
  let previous:RoundaboutState|undefined
  let priorCar:ReturnType<typeof circulatingAtEntry>|undefined
  let looked=false,braked=false
  let lastLook:number|undefined,firstMirror:number|undefined,repeatedMirror=false
  const fault=end.events.find(event=>event.rule==='signal')?.tick
  let exitSignal:'absent'|'wrong'|'late'|'before'|'during'|'atExit'|undefined
  let rightEnded:number|undefined
  function mark(key:Moment['key'],tick:number) {
    timeline.push({key,tick})
  }
  function checks(dual:RoundaboutState['dual']) {
    if(!dual) return
    if(dual.mirrorAt!==null) {
      if(repeatedMirror && firstMirror!==undefined) mark('firstMirror',firstMirror)
      mark('mirror',dual.mirrorAt)
    }
    if(dual.shoulderAt!==null) mark('shoulder',dual.shoulderAt)
  }
  for(const frame of frames) {
    if(frame.world!=='roundabout' || previous?.tick===frame.tick) continue
    const {tick,phase,dual,x,z}=frame
    own[tick]={x,z}
    const actor=circulatingPose(frame.trafficDistance,frame.scenarioId)
    traffic[tick]=actor
    if(!dual && phase==='approach') {
      const car=circulatingAtEntry(actor)
      if(priorCar && car!==priorCar && car!=='approaching') mark(car,tick)
      priorCar=car
    }
    if(previous) {
      if(phase==='approach' && frame.gaze==='left' && previous.gaze!=='left') {
        if(looked) lastLook=tick
        else mark('lookLeft',tick)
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
      if(!dual) {
        if(frame.signal!==previous.signal && frame.signal!=='right') {
          mark(frame.signal==='off' ? 'indicatorOff' : 'oppositeIndicator',tick)
          if(previous.signal==='right') rightEnded=tick
        }
        // Only explain a recorded fault. In particular, automatic cancellation
        // after a completed exit is a normal change of state.
        if(tick===fault) {
          if(frame.signal==='left') exitSignal='wrong'
          else if(frame.signal==='right') exitSignal='late'
          else if(previous.phase==='exit') exitSignal='during'
          else if(rightEnded===tick) exitSignal='atExit'
          else exitSignal=rightEnded===undefined ? 'absent' : 'before'
        }
      }
      if(dual && previous.dual) {
        // A held mirror view is one check. Only add the first view when
        // the driver returned to the mirror before this lane change.
        if(dual.outerAt===null && !dual.changing && dual.mirrorAt===tick && previous.gaze!=='mirror-right') {
          repeatedMirror=firstMirror!==undefined
          firstMirror ??= tick
        }
        if(dual.changeAt===tick) {
          // The simulation evaluates the last two observations BEFORE the lane boundary.
          checks(previous.dual)
          mark('change',tick)
        }
        if(dual.outerAt===tick) mark('outer',tick)
        if((previous.dual.changing || previous.dual.outerAt!==null) && !dual.changing && dual.outerAt===null) {
          mark('returned',tick)
          firstMirror=undefined
          repeatedMirror=false
        }
      }
    }
    previous=frame
  }
  if(lastLook!==undefined) mark('lastLook',lastLook)
  if(end.dual && !end.dual.changing && end.dual.outerAt===null) checks(end.dual)
  // A closest pass is confirmed later than its timestamp. Use the complete event log.
  for(const {rule,tick} of end.events) mark(rule,tick)
  timeline.sort((a,b)=>a.tick-b.tick)
  return {timeline,own,traffic,exitSignal}
}
