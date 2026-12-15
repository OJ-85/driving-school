import type voiceText from '../content/roundabout-voice.json'
import { residentialCueText } from '../content/residential-cue-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { RoundaboutState } from './roundabout'
import { circulatingAtEntry, circulatingPose, nearPuistotieExit, roundaboutRoute } from './roundabout-road'

export type RoundaboutVoice = keyof typeof voiceText
const arrivals = ['roundabout-first','roundabout-second','roundabout-third'] as const

export function roundaboutNavigation(state: RoundaboutState, signalKey?: string, language: LessonLanguage = 'fi', lookKey?: string) {
  const {exitNumber,target} = roundaboutRoute(state.scenarioId)
  const street = target.outgoing.street.name
  const copy = residentialCueText[language]
  if(state.dual) {
    const destination=copy.twoLane.destination
    const angle=Math.atan2(state.x,state.z)
    let instruction=copy.twoLane.inner
    if(state.dual.exiting) instruction=copy.twoLane.exit
    else if(state.dual.changing) instruction=copy.twoLane.changing
    else if(state.dual.outerAt!==null) instruction=angle>Math.PI/2 && angle<3*Math.PI/4 || nearPuistotieExit(state) ?
      copy.twoLane.nextExit :
      copy.twoLane.outer
    return {exitNumber,destination,instruction,voice:undefined}
  }
  const arrival = arrivals[exitNumber-1]
  const destination = copy.voice[arrival] + ' ' + copy.destination(street)
  const signal = copy.signalRight + (signalKey ? ' ('+signalKey+')' : '') + '.'
  let instruction: string, voice: RoundaboutVoice | undefined
  switch (state.phase) {
    case 'approach': {
      voice = arrival
      let guidance = copy.ringYield
      if (lookKey) {
        const car = circulatingAtEntry(circulatingPose(state.trafficDistance))
        guidance = car === 'approaching' ? copy.ringLook(lookKey) : car === 'passing' ? copy.ringPassing : copy.ringPassed
      }
      instruction = destination + ' ' + guidance + (exitNumber === 1 ? ' '+signal : '')
      break
    }
    case 'ring':
      instruction = exitNumber === 1 ? signal+' '+copy.voice['roundabout-leave'] : copy.passFirst
      break
    case 'past-first':
    case 'past-second': {
      const first = state.phase === 'past-first'
      instruction = first ? copy.pastFirst : copy.pastSecond
      if (first && exitNumber === 3) instruction += ' ' + copy.passSecond
      else {
        voice = 'roundabout-leave'
        instruction += ' '+signal+' '+copy.voice[voice]+' '+copy.destination(street)
      }
      break
    }
    case 'exit':
      instruction = copy.exitLane(street)
      break
  }
  return {exitNumber,destination,instruction,voice}
}
