import type voiceText from '../content/roundabout-voice.json'
import { residentialCueText } from '../content/residential-cue-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { RoundaboutState } from './roundabout'
import { nearPuistotieExit, roundaboutRoute } from './roundabout-road'

export type RoundaboutVoice = keyof typeof voiceText
const arrivals = ['roundabout-first','roundabout-second','roundabout-third'] as const

export function roundaboutNavigation(state: RoundaboutState, signalKey?: string, language: LessonLanguage = 'fi') {
  const {exitNumber,target} = roundaboutRoute(state.scenarioId)
  const street = target.outgoing.street.name
  if(state.dual) {
    const destination='Poistu ulkokaistalta pohjoiseen Puistotielle.'
    const angle=Math.atan2(state.x,state.z)
    let instruction='Jatka sisäkaistalla. Tarkista oikea peili ja katve. Kun väli on turvallinen, näytä oikeaa vilkkua ja ohjaa ulkokaistalle.'
    if(state.dual.exiting) instruction='Suorista auto Puistotien oikealle kaistalle.'
    else if(state.dual.changing) instruction='Säilytä turvaväli ja vie kaistanvaihto loppuun.'
    else if(state.dual.outerAt!==null) instruction=angle>Math.PI/2 && angle<3*Math.PI/4 || nearPuistotieExit(state) ?
      'Seuraava haara on Puistotie. Näytä oikeaa vilkkua ja poistu, jos voit tehdä sen turvallisesti.' :
      'Jatka ulkokaistaa Puistotien poistumiseen. Näytä poistumismerkki edellisen haaran jälkeen.'
    return {exitNumber,destination,instruction,voice:undefined}
  }
  const arrival = arrivals[exitNumber-1]
  const copy = residentialCueText[language]
  const destination = copy.voice[arrival] + ' ' + copy.destination(street)
  const signal = copy.signalRight + (signalKey ? ' ('+signalKey+')' : '') + '.'
  let instruction: string, voice: RoundaboutVoice | undefined
  switch (state.phase) {
    case 'approach':
      voice = arrival
      instruction = destination + ' ' + copy.ringYield + (exitNumber === 1 ? ' '+signal : '')
      break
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
