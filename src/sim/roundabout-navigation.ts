import voiceText from '../content/roundabout-voice.json'
import type { RoundaboutState } from './roundabout'
import { nearPuistotieExit, roundaboutRoute } from './roundabout-road'

export type RoundaboutVoice = keyof typeof voiceText
const arrivals = ['roundabout-first','roundabout-second','roundabout-third'] as const

export function roundaboutNavigation(state: RoundaboutState, signalKey?: string) {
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
  const destination = voiceText[arrival] + ' Määränpää: ' + street + '.'
  const signal = 'Näytä oikeaa vilkkua' + (signalKey ? ' ('+signalKey+')' : '') + '.'
  let instruction: string, voice: RoundaboutVoice | undefined
  switch (state.phase) {
    case 'approach':
      voice = arrival
      instruction = destination + ' Väistä ympyrässä ajavaa.' + (exitNumber === 1 ? ' '+signal : '')
      break
    case 'ring':
      instruction = exitNumber === 1 ? signal+' '+voiceText['roundabout-leave'] : 'Kierrä saareketta vastapäivään ensimmäisen liittymän ohi.'
      break
    case 'past-first':
    case 'past-second': {
      const first = state.phase === 'past-first'
      instruction = first ? 'Ensimmäinen liittymä ohitettu.' : 'Toinen liittymä ohitettu.'
      if (first && exitNumber === 3) instruction += ' Jatka vielä toisen liittymän ohi.'
      else {
        voice = 'roundabout-leave'
        instruction += ' '+signal+' '+voiceText[voice]+' Määränpää: '+street+'.'
      }
      break
    }
    case 'exit':
      instruction = 'Suorista auto oikealle kaistalle ('+street+').'
      break
  }
  return {exitNumber,destination,instruction,voice}
}
