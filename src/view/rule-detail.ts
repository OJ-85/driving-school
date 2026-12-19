import { lawReviewLabel, sectionLabel, trafficActEditions } from '../content/law-reviews'
import type { RatedEvent } from '../learning/assessment'
import { assessmentText } from '../content/assessment-translations'
import type { LessonLanguage } from '../content/lesson-translations'

export function ruleReference(event: RatedEvent, language: LessonLanguage) {
  const reference = event.lawCheckedOn ? event.section.replace(/^Tieliikennelaki /,'') : event.section
  const section = reference === assessmentText.fi.goal ? assessmentText[language].goal : sectionLabel(reference, language)
  if (!event.lawCheckedOn) return { title: section }
  const act = trafficActEditions[language]
  return { title: act.title + ', ' + section, act, checked: event.lawCheckedOn, dateLabel: lawReviewLabel(event.lawCheckedOn, language) }
}

export function ruleDetail(event:RatedEvent, language: LessonLanguage = 'fi', tipLanguage = language) {
  const copy = assessmentText[language]
  const detail=document.createElement('p')
  const tip = document.createElement('span')
  tip.lang = tipLanguage
  tip.textContent = event.tip
  detail.append(copy.severity[event.severity]+' · '+copy.areas[event.area]+'. ', tip, ' ')
  const reference = ruleReference(event, language)
  if (reference.act) {
    const { act } = reference
    const link=document.createElement('a'), date=document.createElement('time')
    link.href=act.url
    link.hreflang=act.language
    link.target='_blank'
    link.rel='noopener'
    link.textContent=reference.title
    date.dateTime=reference.checked
    date.textContent=reference.dateLabel
    detail.append(link,' · ',date)
  } else detail.append('('+reference.title+')')
  return detail
}
