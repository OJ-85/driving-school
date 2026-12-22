import {departure,departureSteering,departureTrafficPosition} from './departure'
import {advanceSession,recordInput,startRecording,type Recording} from './replay'
import {HZ,neutral,type Input} from './vehicle'

// Keep the exercise's passing car and repeat the checks only when the
// rear of that car has cleared the front of the stationary car.
export function departureExample(source:Recording):Recording|undefined {
  if (source.authored || source.scenarioId!==departure.scenarios.standard.id) return
  const record:Recording={...source,inputs:[]}
  let state=startRecording(record)
  let cleared:number|undefined
  while (state.world==='departure' && state.outcome==='driving' && state.tick<15*HZ) {
    const {tick,speed}=state
    if (departureTrafficPosition(state)==='ahead') cleared ??= tick
    const elapsed=cleared===undefined ? -1 : tick-cleared
    const go=elapsed>=1.5*HZ
    const input:Input={...neutral,gas:go && speed<4,steer:go ? departureSteering(state) : 0}
    if (tick<.5*HZ) input.check='mirror-center'
    if (tick>=.75*HZ && tick<1.25*HZ) input.check='shoulder-left'
    if (tick===1.5*HZ) input.signal='left'
    if (elapsed>=0 && elapsed<.5*HZ) input.check='mirror-left'
    if (elapsed>=.75*HZ && elapsed<1.25*HZ) input.check='shoulder-left'
    recordInput(record.inputs,input)
    state=advanceSession(state,input,record.version)
    if (state.world!=='departure' || state.events.length || state.trafficBraking) return
  }
  if (state.world==='departure' && state.outcome==='finished' && state.mirrorChecked &&
    state.shoulderChecked && state.signal==='off') return record
}
