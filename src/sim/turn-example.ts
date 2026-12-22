import type {CycleTurnState} from './cycle-turn'
import type {LeftTurnState} from './left-turn'
import {distanceToTurn,turnSteering} from './turn-route'
import {exampleBrakeDemand,HZ,neutral,type Input} from './vehicle'

// Hold the brake through the wait. Repeat the mirror check before moving,
// then check the blind spot again on the final approach to the bend.
export function turnExampleDriver() {
  let braking=false
  let cleared:number|undefined
  return (state:CycleTurnState|LeftTurnState,stopDistance:number,clear:boolean):Input=>{
    const {tick,speed}=state
    const left=state.world==='left-turn'
    if (clear) cleared ??= tick
    const elapsed=cleared===undefined ? -1 : tick-cleared
    const go=elapsed>=HZ
    const remaining=distanceToTurn(state)
    braking ||= stopDistance<=speed*speed/4
    const input:Input={...neutral,brake:braking && !go ? exampleBrakeDemand(2) : false,
      gas:go && speed<4,steer:go ? turnSteering(state) : 0}
    if (tick===HZ/2) input.signal=left ? 'left' : 'right'
    if (tick<HZ*.4 || (elapsed>=HZ/4 && elapsed<.75*HZ)) input.check=left ? 'mirror-left' : 'mirror-right'
    if ((tick>=HZ && tick<1.5*HZ) || (go && !state.turning && remaining>0 && remaining<=1.8)) {
      input.check=left ? 'shoulder-left' : 'shoulder-right'
    }
    return input
  }
}
