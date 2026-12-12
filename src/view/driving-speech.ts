import type { LessonLanguage } from '../content/lesson-translations'
import { examRoadText } from '../content/exam-road-text'
import { residentialCueText } from '../content/residential-cue-text'
import { ruralCueText } from '../content/rural-cue-text'
import type { InstructorCue } from '../learning/instructor'
import { routeVoiceCue, type VoiceCue } from '../sim/exam-route'
import { freeNavigation, freeNavigationCaption } from '../sim/free-driving'
import type { Session } from '../sim/replay'
import { roundaboutNavigation, type RoundaboutVoice } from '../sim/roundabout-navigation'
import { ruralTour, ruralVoiceCue } from '../sim/rural-tour'
import { HZ } from '../sim/vehicle'

type Recording = VoiceCue | RoundaboutVoice | `rural-tour/${keyof typeof ruralTour.voice}` | `signposted/${string}` | `free-driving/${string}` | `instructor/${InstructorCue}`

export interface DrivingSpeech {
  recording: Recording
  text: string
  approach?: number
}

export function navigationSpeech(state: Session, language: LessonLanguage): DrivingSpeech | undefined {
  switch (state.world) {
    case 'free-drive': {
      const turn = freeNavigation(state)
      if (turn) return {recording:`free-driving/${turn.voice}`, text:freeNavigationCaption(state, turn, language),
        approach:state.arrived ? undefined : state.lane}
      break
    }
    case 'roundabout': {
      const {voice} = roundaboutNavigation(state, undefined, language)
      if (voice) return {recording:voice, text:residentialCueText[language].voice[voice]}
      break
    }
    case 'exam-road': {
      const voice = routeVoiceCue(state)
      if (voice) return {recording:voice, text:examRoadText[language].voice[voice]}
      break
    }
    case 'rural-tour': {
      const voice = ruralVoiceCue(state)
      if (voice) return {recording:`rural-tour/${voice}`, text:examRoadText[language].rural[voice]}
      break
    }
    case 'signposted': {
      if (state.tick >= 7 * HZ) break
      const copy = ruralCueText[language]
      return {recording:`signposted/${state.detour ? 'koivula-signposted-koskela' : state.scenarioId}`,
        text:copy.destination(state.destination) + ' ' + copy.followSigns}
    }
  }
}
