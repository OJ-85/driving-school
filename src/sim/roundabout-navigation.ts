import type voiceText from '../content/roundabout-voice.json'
import { residentialCueText } from '../content/residential-cue-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { RoundaboutState } from './roundabout'
import { outerLanePreparation } from './two-lane-roundabout'
import { beforeRoundaboutExit, circulatingAtEntry, circulatingPose, nearPuistotieExit, roundaboutExitProgress, roundaboutRoute } from './roundabout-road'

export type RoundaboutVoice = keyof typeof voiceText
const arrivals = ['roundabout-first','roundabout-second','roundabout-third'] as const
type SignalPrompt = 'early' | 'due' | undefined

export function roundaboutNavigation(state: RoundaboutState, lookKey?: string, language: LessonLanguage = 'fi') {
  const {exitNumber,target} = roundaboutRoute(state.scenarioId)
  const street = target.outgoing.street.name
  const copy = residentialCueText[language]
  if(state.dual) {
    const destination=copy.twoLane.destination
    const angle=Math.atan2(state.x,state.z)
    let instruction=copy.twoLane.inner
    let signal:SignalPrompt
    if(state.dual.exiting) instruction=copy.twoLane.exit
    else if(state.dual.changing) {
      instruction=copy.twoLane.changing
      signal='due'
    } else if(state.dual.outerAt!==null) {
      const next = angle>Math.PI/2 && angle<3*Math.PI/4 || nearPuistotieExit(state)
      instruction=next ? copy.twoLane.nextExit : copy.twoLane.outer
      signal=next ? 'due' : 'early'
    } else {
      const preparation=outerLanePreparation(state)
      if(preparation.conflict) instruction=copy.twoLane[preparation.conflict]
      else if(preparation.ready && state.hazardsSince==null)
        instruction=state.signal==='right' ? copy.twoLane.move : copy.twoLane.prepare
      if(preparation.ready || state.hazardsSince!=null) signal='due'
      return {exitNumber,destination,instruction,voice:undefined,signal,preparation}
    }
    return {exitNumber,destination,instruction,voice:undefined,signal}
  }
  const arrival = arrivals[exitNumber-1]
  const destination = copy.voice[arrival] + ' ' + copy.destination(street)
  let instruction: string, voice: RoundaboutVoice | undefined
  switch (state.phase) {
    case 'approach': {
      voice = arrival
      let guidance = copy.ringYield
      if (lookKey) {
        const car = circulatingAtEntry(circulatingPose(state.trafficDistance))
        guidance = car === 'approaching' ? copy.ringLook(lookKey) : car === 'passing' ? copy.ringPassing : copy.ringPassed
      }
      instruction = destination + ' ' + guidance
      break
    }
    case 'ring':
      instruction = exitNumber === 1 ? copy.voice['roundabout-leave'] : copy.passFirst
      break
    case 'past-first':
    case 'past-second': {
      const first = state.phase === 'past-first'
      instruction = first ? copy.pastFirst : copy.pastSecond
      if (first && exitNumber === 3) instruction += ' ' + copy.passSecond
      else {
        voice = 'roundabout-leave'
        instruction += ' '+copy.voice[voice]+' '+copy.destination(street)
      }
      break
    }
    case 'exit':
      instruction = copy.exitLane(street)
      break
  }
  let signal:SignalPrompt
  if (state.phase === 'exit') {
    if (!roundaboutExitProgress(state,target.outgoing).signalFinished) signal = 'due'
  } else {
    signal = exitNumber === 1 || state.phase === beforeRoundaboutExit(exitNumber) ? 'due' : 'early'
  }
  return {exitNumber,destination,instruction,voice,signal}
}
