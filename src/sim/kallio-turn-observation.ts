import { kallioTurnJunctions, observationApproach } from '../content/kallio-route-drive'
import type { kallioTurnSignal } from './kallio-turn-signal'
import { isCheck, turnCheck, type Check, type Gaze, type TurnObservationFault } from './observation'
import type { Vehicle } from './vehicle'

interface Seen {gaze:Check; tick:number}
export interface KallioObservation {
  correct:number
  entry?:string
  checks:readonly Seen[]
  bend?:{tick:number;position:{x:number;z:number}}
}
export interface KallioObservationEvent extends TurnObservationFault {
  junction:string
  sv:string|null
  checkedAt?:number
}

export function observeKallioTurn(previous:KallioObservation,turn:ReturnType<typeof kallioTurnSignal>,car:Vehicle,gaze:Gaze,tick:number) {
  const approach=turn.tracker.approach,exit=turn.confirmed
  // Use the detected turn through the junction. Before steering, identify the incoming
  // street from the mapped approach even when the learner pauses to let a pedestrian pass.
  let entry=exit?.entry
  if (!entry && approach) entry=kallioTurnJunctions[approach.junction].entries[approach.entry].key
  if (!entry && car.speed>=0 && (isCheck(gaze) || previous.entry)) entry=observationApproach(car)
  let checks=entry && previous.entry===entry ? previous.checks : []
  if (entry && isCheck(gaze) && !checks.some(c=>c.gaze===gaze)) checks=[...checks,{gaze,tick}]
  const started=exit?.started ?? approach?.bend?.started
  const bend=started===tick ? {tick,position:{x:car.x,z:car.z}} : started===previous.bend?.tick ? previous.bend : undefined
  let correct=previous.correct
  const faults:KallioObservationEvent[]=[]
  if (exit && bend) {
    for (const missed of ['mirror','shoulder'] as const) {
      const seen=checks.find(c=>turnCheck(exit.side,c.gaze)===missed)
      if (!seen || seen.tick>=bend.tick) faults.push({rule:'turnObservation',missed,side:exit.side,tick:bend.tick,
        position:bend.position,junction:exit.junction,street:exit.street,sv:exit.sv,...(seen && {checkedAt:seen.tick})})
    }
    if (!faults.length) correct++
  }
  const state:KallioObservation=exit ? {correct,checks:[]} : {correct,entry,checks,bend}
  return {state,faults}
}
