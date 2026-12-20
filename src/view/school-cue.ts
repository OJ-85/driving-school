import type { LessonLanguage } from '../content/lesson-translations'
import { schoolZoneText } from '../content/school-zone-text'
import { defaultLabel, type KeyLabel } from '../controls/bindings'
import { exceedsSchoolSpeed, postedLimit, schoolChildRanges, schoolZone, type SchoolState } from '../sim/school-zone'

// Coaching margin for the simulator. Allow time to read the prompt and
// for the pedals to respond, then aim for a gradual reduction at 3 m/s².
function needsBrake(s:SchoolState, target:number, distance:number) {
  // Keep the prompt steady as braking shortens the estimated distance.
  return s.brake > 0.01 || distance <= s.speed * 1.25 + (s.speed ** 2 - (target / 3.6) ** 2) / 6
}

export function schoolCue(s:SchoolState, key:KeyLabel = defaultLabel, language:LessonLanguage = 'fi', coach = true) {
  const copy = schoolZoneText[language]
  if (!coach) return copy.task
  const {map,triggers} = schoolZone
  const limit = postedLimit(s.z)
  const front = s.z - 2.2, rear = s.z + 2.2
  const sign = front - map.entryZ
  const range = schoolChildRanges(s.children).find(zone=>rear >= zone.finish)
  const target = triggers.cautionSpeed
  const gate = range ? front - range.start : Infinity
  const targetLabel = copy.target+' '+target+' km/h.'
  let message:string, goal:number, distance:number
  if (sign > 0 && gate > sign) {
    goal = map.schoolLimit
    distance = sign
    message = copy.nextSign(goal,Math.ceil(sign))
  } else if (range) {
    goal = target
    distance = gate
    message = gate > 0 ? copy.gateAhead(Math.ceil(gate))+' '+targetLabel
      : copy.approachingChildren+'. '+targetLabel+' '+copy.untilClear+' · '+(rear-range.finish<1 ? '<1' : Math.ceil(rear-range.finish))+' m.'
  } else {
    goal = limit
    distance = 0
    message = front > map.exitZ ? copy.clear+'. '+copy.keepLimit(limit,Math.ceil(front-map.exitZ))
      : copy.continueRoad+' '+copy.sign+' '+limit+' km/h.'
  }
  const overGoal = exceedsSchoolSpeed(s.speed,goal)
  if (exceedsSchoolSpeed(s.speed,limit) || (overGoal && needsBrake(s,goal,distance)))
    return copy.slow(key('brake',language))+' '+message
  if (overGoal) return copy.ease+' '+message
  return s.brake > 0.2 && s.speed > 0 ? copy.release+' '+message : message
}
