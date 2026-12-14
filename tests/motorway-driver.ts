import {motorwayBoardLimit,winterMotorway} from '../src/content/motorway-road'
import {motorwaySteering,type MotorwayState} from '../src/sim/motorway'
import {neutral,type Input} from '../src/sim/vehicle'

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
