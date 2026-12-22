import {twoLaneRoundabout} from '../content/road-scenarios'
import {advanceSession,recordInput,startRecording,type Recording} from './replay'
import type {RoundaboutState} from './roundabout'
import {roundaboutNavigation} from './roundabout-navigation'
import {circulatingAtEntry,circulatingPose,roundabout,roundaboutSteering} from './roundabout-road'
import {outerLanePreparation} from './two-lane-roundabout'
import {exampleBrakeDemand,HZ,neutral,type Input} from './vehicle'

function entryDriver() {
  let passing:number|undefined,passed:number|undefined
  return (state:RoundaboutState):Input=>{
    const {tick,speed}=state
    const car=circulatingAtEntry(circulatingPose(state.trafficDistance))
    if (car==='passing') passing ??= tick
    if (car==='passed') passed ??= tick
    const wait=passed===undefined || tick-passed<HZ/2
    const input:Input={...neutral,steer:roundaboutSteering(state),gas:!wait && speed<5}
    if (tick<.5*HZ || (passing!==undefined && tick-passing<.4*HZ)) input.look=-1
    if (wait && tick>=HZ && speed>2.5) input.brake=exampleBrakeDemand(1.4)
    if (tick>=.75*HZ && state.signal==='off' && roundaboutNavigation(state).signal==='due') input.signal='right'
    if (state.phase==='exit' && state.signal==='right' && !roundaboutNavigation(state).signal) input.signal='off'
    return input
  }
}

function outerLaneDriver() {
  let clear:number|undefined
  return (state:RoundaboutState):Input=>{
    const {tick,dual}=state
    const input:Input={...neutral,gas:state.speed<4.2,steer:roundaboutSteering(state)}
    if (!dual) throw Error('Expected the inner lane of Asemanaukio')
    if (dual.exiting) {
      if (state.signal==='right' && -state.z>twoLaneRoundabout.map.flareStart && Math.cos(state.heading)>.96) input.signal='off'
    } else if (dual.outerAt!==null) {
      if (tick-dual.outerAt>=HZ && state.signal==='off' && roundaboutNavigation(state).signal==='due') input.signal='right'
    } else if (!dual.changing) {
      const gap=outerLanePreparation(state)
      if (gap.conflict) clear=undefined
      else clear ??= tick
      // Check the outer lane again once the passing car has made room.
      const elapsed=clear===undefined ? -1 : tick-clear
      if (tick<.5*HZ || (elapsed>=0 && elapsed<.4*HZ)) input.check='mirror-right'
      if (elapsed>=.5*HZ && elapsed<.9*HZ) input.check='shoulder-right'
      if (elapsed>=HZ && gap.ready && state.signal==='off') input.signal='right'
    }
    return input
  }
}

export function roundaboutExample(source:Recording):Recording|undefined {
  if (source.authored || !Object.values(roundabout.scenarios).some(s=>s.id===source.scenarioId)) return
  const record:Recording={...source,inputs:[]}
  let state=startRecording(record)
  if (state.world!=='roundabout') return
  const drive=state.dual ? outerLaneDriver() : entryDriver()
  while (state.outcome==='driving' && state.tick<40*HZ) {
    const input=drive(state)
    recordInput(record.inputs,input)
    state=advanceSession(state,input,record.version)
    if (state.world!=='roundabout' || state.events.length || state.braking) return
  }
  if (state.outcome==='finished' && state.phase==='exit' && state.signal==='off') return record
}
