import { cityCueText } from '../content/city-cue-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { signedRoadFor } from '../content/road-scenarios'
import { ruralCueText } from '../content/rural-cue-text'
import { signGuideText } from '../content/sign-guide-text'
import type { KeyLabel } from '../controls/bindings'
import { signDistance, signedChecks, signedTurn, signedTurnWindow, type SignpostedState } from '../sim/signposted'

// Wait for the learner's own signal. Neither the destination nor the correct
// arrow determines which side to check, even on a wrong turn.
export function signedPreparation(s:SignpostedState,key:KeyLabel,language:LessonLanguage) {
  const board=signedRoadFor(s).boards[s.decisions.length]
  if (!board || s.turning || s.outcome!=='driving' || signDistance(s,board)>0) return
  const {approach}=signedTurn(s,board)
  if (approach<=0) return
  const city=cityCueText[language]
  if (s.hazardsSince!=null) return city.hazards(key('hazardLights',language))
  if (s.signal==='off') {
    if (approach>Math.max(signedTurnWindow,2*s.speed))
      return signGuideText[language].prepare(key('signalLeft',language),key('signalRight',language))
    return
  }
  // Allow for pedal lag and a 5 m/s² slowdown towards the practice turn
  // speed of 5 m/s before the simulator's 12 m turn window.
  const slowAt=s.speed*.7+(s.speed*s.speed-5*5)/(2*5)+signedTurnWindow
  if (s.speed>6 && approach<=slowAt)
    return ruralCueText[language].slow(key('brake',language))
  // Leave time to face forward again. Avoid suggesting a glance in the junction.
  if (approach<=Math.max(signedTurnWindow,s.speed*1.5)) return city.checkPath
  const left=s.signal==='left'
  const {mirror,shoulder}=signedChecks(s,s.signal)
  if (!mirror) return left
    ? city.sideOrCenterMirror(city.side.left,key('mirror-left',language),key('mirror-center',language))
    : city.laneMirror(city.side.right,key('mirror-right',language),false)
  if (!shoulder) return city.laneShoulder(left,key(left?'shoulder-left':'shoulder-right',language),false)
  return city.checkPath
}
