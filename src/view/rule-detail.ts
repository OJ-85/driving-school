import { lawReviewLabel, trafficAct } from '../content/law-reviews'
import type { RatedEvent } from '../learning/assessment'

export function ruleDetail(event:RatedEvent) {
  const detail=document.createElement('p')
  detail.textContent=event.severity+' · '+event.area+'. '+event.tip+' '
  if (event.lawCheckedOn) {
    const link=document.createElement('a'), date=document.createElement('time')
    link.href=trafficAct.url
    link.target='_blank'
    link.rel='noopener'
    link.textContent=trafficAct.title+', '+event.section
    date.dateTime=event.lawCheckedOn
    date.textContent=lawReviewLabel(event.lawCheckedOn)
    detail.append(link,' · ',date)
  } else detail.append('('+event.section+')')
  return detail
}
