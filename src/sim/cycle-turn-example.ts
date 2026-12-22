import {cycleTurn,riderCrossing} from './cycle-turn'
import {advanceSession,recordInput,startRecording,type Recording} from './replay'
import {distanceToTurn,turnSteering} from './turn-route'
import {exampleBrakeDemand,HZ,neutral,type Input} from './vehicle'

// Keep the rider's original motion. Wait on the approach and use the same
// steering geometry as the lesson once the rider has crossed the entire road.
export function cycleTurnExample(source:Recording):Recording|undefined {
  if (source.authored || !Object.values(cycleTurn.scenarios).some(s=>s.id===source.scenarioId)) return
  const record:Recording={...source,inputs:[]}
  let state=startRecording(record)
  let braking=false
  let cleared:number|undefined
  while (state.world==='cycle-turn' && state.outcome==='driving' && state.tick<20*HZ) {
    const {tick,speed}=state
    if (riderCrossing(state)==='across') cleared ??= tick
    const elapsed=cleared===undefined ? -1 : tick-cleared
    const go=elapsed>=HZ
    const remaining=distanceToTurn(state)
    braking ||= remaining<=2+speed*speed/4
    const input:Input={...neutral,brake:braking && !go ? exampleBrakeDemand(2) : false,
      gas:go && speed<4,steer:go ? turnSteering(state) : 0}
    if (tick===HZ/2) input.signal='right'
    if (tick<HZ*.4 || (elapsed>=HZ/4 && elapsed<.75*HZ)) input.check='mirror-right'
    if ((tick>=HZ && tick<1.5*HZ) || (go && !state.turning && remaining>0 && remaining<=1.8)) input.check='shoulder-right'
    recordInput(record.inputs,input)
    state=advanceSession(state,input,record.version)
    if (state.world!=='cycle-turn' || state.events.length || state.yielding) return
  }
  if (state.world==='cycle-turn' && state.outcome==='finished' && state.mirrorChecked &&
    state.shoulderChecked && state.signal==='off') return record
}
