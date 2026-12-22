import {changeSteering,laneApproach,laneChange,laneChangeConflict,laneSpacing} from './lane-change'
import {advanceSession,recordInput,startRecording,type Recording} from './replay'
import {HZ,neutral,type Input} from './vehicle'

// Let the adjacent car pass. Use the actual gap to time the final checks,
// including the following car in the zipper merge.
export function laneChangeExample(source:Recording):Recording|undefined {
  if (source.authored || !Object.values(laneChange.scenarios).some(s=>s.id===source.scenarioId)) return
  const record:Recording={...source,inputs:[]}
  let state=startRecording(record)
  let clear:number|undefined
  while (state.world==='lane-change' && state.outcome==='driving' && state.tick<40*HZ) {
    const {tick,target,phase,speed,zipper,rearAmbulance}=state
    if (laneSpacing(state).position==='ahead') clear ??= tick
    const elapsed=clear===undefined ? -1 : tick-clear
    const go=phase!=='approach' || (elapsed>=1.5*HZ && !laneApproach(state) && !laneChangeConflict(state))
    const input:Input={...neutral,gas:go && speed<(zipper ? 6.5 : 8),steer:go ? changeSteering(state) : 0}
    if (rearAmbulance && tick<.4*HZ) input.check='mirror-center'
    const first=rearAmbulance ? .5*HZ : 0
    if ((tick>=first && tick<first+.4*HZ) || (elapsed>=0 && elapsed<.4*HZ)) input.check=`mirror-${target}`
    if (elapsed===.5*HZ) input.signal=target
    if (elapsed>=.75*HZ && elapsed<1.25*HZ) input.check=`shoulder-${target}`
    if (phase==='settled' && state.signal!=='off') input.signal='off'
    recordInput(record.inputs,input)
    state=advanceSession(state,input,record.version)
    if (state.world!=='lane-change' || state.events.length || state.trafficBraking || state.rearAmbulance?.braking) return
  }
  if (state.world==='lane-change' && state.outcome==='finished' && state.phase==='settled' && state.signal==='off') return record
}
