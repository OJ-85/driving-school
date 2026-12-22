import {cycleTurn,riderCrossing} from './cycle-turn'
import {advanceSession,recordInput,startRecording,type Recording} from './replay'
import {turnExampleDriver} from './turn-example'
import {distanceToTurn} from './turn-route'
import {HZ} from './vehicle'

// Keep the rider's original motion. Wait on the approach and use the same
// steering geometry as the lesson once the rider has crossed the entire road.
export function cycleTurnExample(source:Recording):Recording|undefined {
  if (source.authored || !Object.values(cycleTurn.scenarios).some(s=>s.id===source.scenarioId)) return
  const record:Recording={...source,inputs:[]}
  let state=startRecording(record)
  const drive=turnExampleDriver()
  while (state.world==='cycle-turn' && state.outcome==='driving' && state.tick<20*HZ) {
    const input=drive(state,distanceToTurn(state)-2,riderCrossing(state)==='across')
    recordInput(record.inputs,input)
    state=advanceSession(state,input,record.version)
    if (state.world!=='cycle-turn' || state.events.length || state.yielding) return
  }
  if (state.world==='cycle-turn' && state.outcome==='finished' && state.mirrorChecked &&
    state.shoulderChecked && state.signal==='off') return record
}
