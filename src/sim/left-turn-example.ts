import {behindOncomingLine,leftTurn,leftTurnLineDistance,oncomingClearedZ,type LeftTurnState} from './left-turn'
import {advanceSession,recordInput,startRecording,type Recording} from './replay'
import {protectedTurnLights} from './traffic-lights'
import {turnExampleDriver} from './turn-example'
import {HZ} from './vehicle'

function clearToStart({tick,signalOffsetSeconds,traffic}:LeftTurnState) {
  const lights=signalOffsetSeconds===undefined ? undefined : protectedTurnLights(tick,signalOffsetSeconds)
  if (lights && lights.player!=='green') return false
  return traffic.every(car=>car.z>oncomingClearedZ ||
    (lights?.oncoming==='red' && behindOncomingLine(car) && car.speed===0))
}

export function leftTurnExample(source:Recording):Recording|undefined {
  if (source.authored || !Object.values(leftTurn.scenarios).some(s=>s.id===source.scenarioId)) return
  const record:Recording={...source,inputs:[]}
  let state=startRecording(record)
  const drive=turnExampleDriver()
  while (state.world==='left-turn' && state.outcome==='driving' && state.tick<30*HZ) {
    const input=drive(state,leftTurnLineDistance(state)-1.5,clearToStart(state))
    recordInput(record.inputs,input)
    state=advanceSession(state,input,record.version)
    if (state.world!=='left-turn' || state.events.length || state.traffic.some(car=>car.brakingForPlayer)) return
  }
  if (state.world==='left-turn' && state.outcome==='finished' && state.turnComplete &&
    state.mirrorChecked && state.shoulderChecked && state.signal==='off') return record
}
