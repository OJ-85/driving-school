import { assessmentText } from '../content/assessment-translations'
import type { LessonLanguage } from '../content/lesson-translations'
import type { Session } from '../sim/replay'
import { parkingBrakeApplied } from '../sim/vehicle-exit'

// Read transitions from the recorded state, including the exit sequence's own brake.
export function replayControls(frames: readonly Session[], language: LessonLanguage) {
  const copy = assessmentText[language]
  const checks: { tick:number, label:string }[] = []
  let front = false, rear = false, hazards = false, hornHeld = false
  let brakeApplied = false
  for (const frame of frames) {
    const applied = parkingBrakeApplied(frame)
    if (applied !== brakeApplied) {
      brakeApplied = applied
      checks.push({tick:frame.tick,label:applied ? copy.brakeOn : copy.brakeOff})
    }
    if (!!frame.horn !== hornHeld) {
      hornHeld = !!frame.horn
      checks.push({tick:frame.tick,label:hornHeld ? copy.hornOn : copy.hornOff})
    }
    if ((frame.hazardsSince != null) !== hazards) {
      hazards = frame.hazardsSince != null
      checks.push({tick:frame.tick,label:hazards ? copy.hazardsOn : copy.hazardsOff})
    }
    if (!!frame.frontFog !== front) {
      front = !!frame.frontFog
      checks.push({tick:frame.tick,label:front ? copy.frontFogOn : copy.frontFogOff})
    }
    if (!!frame.rearFog !== rear) {
      rear = !!frame.rearFog
      checks.push({tick:frame.tick,label:rear ? copy.rearFogOn : copy.rearFogOff})
    }
  }
  return checks
}
