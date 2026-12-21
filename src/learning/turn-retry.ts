import type { LessonLanguage } from '../content/lesson-translations'
import { confirmedTurn } from '../sim/free-turn-signal'
import { freeLanes } from '../content/free-driving'
import { advanceSession, startRecording, type Recording, type Session } from '../sim/replay'
import type { ReplayFrames } from '../sim/replay-frames'
import { eventsFor, type RatedEvent } from './assessment'

// Older Koivula recordings only report the exit. Follow the actual bend, including
// corrections, without retaining every frame or modifying the archived assessment.
function recordedTurnStart(source:Recording,exit:number,playback?:ReplayFrames) {
  // Saved reviews already have keyframes. Version 29 added the bend to the observation log.
  const prior=playback?.at(exit-1)
  if(prior?.world==='free-drive' && prior.turnObservation) {
    const turn=prior.turnSignals?.turn,frame=playback?.at(exit)
    if(turn && frame?.world==='free-drive' && confirmedTurn(freeLanes[turn.approachLane],freeLanes[frame.lane],frame.speed)===turn.side)
      return prior.turnObservation.bend?.tick
    return
  }
  let state:Session=startRecording(source)
  let started:number|undefined
  for(let i=0;i<exit;i++) {
    if(state.world!=='free-drive') return
    const previous=state.turnSignals?.turn
    state=advanceSession(state,source.inputs[i],source.version)
    if(state.world!=='free-drive') return
    if(state.tick===exit) {
      if(previous && confirmedTurn(freeLanes[previous.approachLane],freeLanes[state.lane],state.speed)===previous.side)
        return started
      return
    }
    const turn=state.turnSignals?.turn
    if(!turn) started=undefined
    else if(turn.side!==previous?.side || turn.approachLane!==previous.approachLane) started=state.tick
  }
}

// The indicator is graded on the exit, which can be several seconds after the
// driver needed to signal. Only change the handover for the selected signal row.
export function retryTurnStart(source:Recording,end:Session,entry:RatedEvent,language:LessonLanguage,playback?:ReplayFrames) {
  if(end.world!=='free-drive' && end.world!=='kallio') return
  const index=end.events.findIndex(e=>e.tick===entry.tick && e.rule==='signal')
  if(index<0 || eventsFor(end,language)[index]?.title!==entry.title) return
  const event=end.events[index]
  if(event.rule!=='signal') return
  const started='started' in event ? event.started : event.timing?.started ?? recordedTurnStart(source,event.tick,playback)
  if(started!==undefined && started<entry.tick) return started
}
