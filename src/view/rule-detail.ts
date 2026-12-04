import { lawReviewLabel, trafficAct } from '../content/law-reviews'
import type { RatedEvent } from '../learning/assessment'
import { assessmentText } from '../content/assessment-translations'
import type { LessonLanguage } from '../content/lesson-translations'

export function ruleDetail(event:RatedEvent, language: LessonLanguage = 'fi') {
  const copy = assessmentText[language]
  const detail=document.createElement('p')
  detail.textContent=copy.severity[event.severity]+' · '+copy.areas[event.area]+'. '+event.tip+' '
  if (event.lawCheckedOn) {
    const link=document.createElement('a'), date=document.createElement('time')
    link.href=trafficAct.url
    link.target='_blank'
    link.rel='noopener'
    link.textContent=trafficAct.title+', '+event.section
    date.dateTime=event.lawCheckedOn
    date.textContent=lawReviewLabel(event.lawCheckedOn)
    detail.append(link,' · ',date)
  } else detail.append('('+(event.section === assessmentText.fi.goal ? copy.goal : event.section)+')')
  return detail
}
