import {motorway,motorwayBoardLimit,rampShift,winterMotorway} from '../src/content/motorway-road'
import type {MotorwayState} from '../src/sim/motorway'
import {neutral,type Input} from '../src/sim/vehicle'

// Keep the raw simulation fixture independent of the learner's steering cues.
const {map}=motorway
function motorwaySteering(s:MotorwayState) {
  const openingExit = s.phase==='main' && s.z<map.exitFullZ && s.signal==='right'
  const aux = s.phase==='entry' && s.signal!=='left' || openingExit || s.phase==='leaving' || s.phase==='exit'
  const target=(aux ? 1.5 : 0.5)*map.laneWidth + (aux ? rampShift(s.z-0.45*s.speed) : 0)
  const lookAhead=Math.max(10,0.55*s.speed)
  const desired=Math.max(-0.2,Math.min(0.24,(target-s.x)/lookAhead))
  const predicted=s.heading+0.25*s.speed*Math.tan(s.steering)/2.65
  return predicted > desired+0.012 ? -1 : predicted < desired-0.012 ? 1 : 0
}

// The reference driver follows the posted route. Tests can vary one input
// without changing the speed controller or the steering assistance.
export function motorwayInput(state:MotorwayState,cruise:number,merge=380) {
  const {tick,z,phase,signal,speed}=state
  const ramp=phase==='exit'
  const reduced=motorwayBoardLimit(state)===winterMotorway.variableSign.limit
  const target=ramp ? 15.7 : reduced ? 21 : cruise
  const input:Input={...neutral,gas:tick>300 && speed<target,brake:(ramp || reduced) && speed>target+0.3,steer:motorwaySteering(state)}
  if(tick===merge-38) input.check='mirror-left'
  if(tick===merge-15) input.check='shoulder-left'
  if(tick===merge) input.signal='left'
  if(z< -220 && z> -240) input.check='mirror-right'
  if(z<= -240 && z> -260) input.check='shoulder-right'
  if(z<= -260 && phase==='main' && signal!=='right') input.signal='right'
  return input
}
