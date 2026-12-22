import {roadScenarios} from '../content/road-scenarios'
import {viewObscured} from './condensation'
import {crossingDistance,crossingGrip,crossings,vanScreensWalker,walkerOnFarPavement} from './crossing'
import {advanceSession,recordInput,startRecording,type Recording} from './replay'
import {exampleBrakeDemand,HZ,neutral,type Input} from './vehicle'

// Replay the same pedestrian, weather and visibility using only driver controls.
export function crossingExample(source:Recording):Recording|undefined {
  if (source.authored || !roadScenarios.crossingById.has(source.scenarioId)) return
  const record:Recording={...source,inputs:[]}
  let state=startRecording(record)
  if (state.world!=='crossing') return
  const van=crossings.scenarios[state.crossing].stoppedVan
  let braking=false
  let stopped:number|undefined
  let blocked=false
  let visible:number|undefined
  let checkedClear=false
  while (state.world==='crossing' && state.outcome==='driving' && state.tick<30*HZ) {
    const {tick,speed,glass,season}=state
    const mist=glass && viewObscured(glass)
    const screened=vanScreensWalker(state)
    if (screened) blocked=true
    else if (blocked) visible ??= tick
    if (state.stoppedBeside) stopped ??= tick
    const recheck=stopped!==undefined && tick-stopped>=HZ/2 && tick-stopped<1.25*HZ
    const opening=visible!==undefined && tick-visible>=HZ/4 && tick-visible<HZ
    const look=!mist && (van ? (screened && tick<HZ) || opening || recheck : tick%(2*HZ)>=HZ/2 && tick%(2*HZ)<HZ)
    if (recheck && !screened) checkedClear=true
    const go=walkerOnFarPavement(state) && (!van || (checkedClear && !recheck))
    const input:Input={...neutral,look:look ? 1 : 0,...(glass && {demister:true})}
    if (!mist) {
      // Slow on the approach before either axle reaches the slippery patch.
      // Keep the final stopping point on the approach side of the crossing.
      const deceleration=2
      braking ||= crossingDistance(state)<=2+speed*speed/(2*deceleration)
      if (go) input.gas=speed<7
      else if (braking) input.brake=exampleBrakeDemand(deceleration,crossingGrip(state))
      else if ((season || state.runStartedAt===null) && tick>=HZ && speed>4) input.brake=.18
      else input.gas=speed<3.6 ? .25 : false
    }
    recordInput(record.inputs,input)
    state=advanceSession(state,input,record.version)
    if (state.world!=='crossing' || state.events.length) return
  }
  if (state.world==='crossing' && state.outcome==='finished' && (!van || checkedClear)) return record
}
