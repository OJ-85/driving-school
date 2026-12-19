import { lawReviewLabel, sectionLabel, trafficActEditions } from '../content/law-reviews'
import type { RatedEvent } from '../learning/assessment'
import { assessmentText } from '../content/assessment-translations'
import type { LessonLanguage } from '../content/lesson-translations'

export function ruleDetail(event:RatedEvent, language: LessonLanguage = 'fi', tipLanguage = language) {
  const copy = assessmentText[language]
  const detail=document.createElement('p')
  const tip = document.createElement('span')
  tip.lang = tipLanguage
  tip.textContent = event.tip
  detail.append(copy.severity[event.severity]+' · '+copy.areas[event.area]+'. ', tip, ' ')
  const reference = event.lawCheckedOn ? event.section.replace(/^Tieliikennelaki /,'') : event.section
  const section = reference === assessmentText.fi.goal ? copy.goal : sectionLabel(reference, language)
  if (event.lawCheckedOn) {
    const act = trafficActEditions[language]
    const link=document.createElement('a'), date=document.createElement('time')
    link.href=act.url
    link.hreflang=act.language
    link.target='_blank'
    link.rel='noopener'
    link.textContent=act.title+', '+section
    date.dateTime=event.lawCheckedOn
    date.textContent=lawReviewLabel(event.lawCheckedOn, language)
    detail.append(link,' · ',date)
  } else detail.append('('+section+')')
  return detail
}
