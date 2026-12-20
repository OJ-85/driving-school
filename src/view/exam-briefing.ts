import { examBriefingText } from '../content/exam-briefing-text'
import { examResultText } from '../content/exam-result-text'
import { guidedTaskText } from '../content/guided-task-translations'
import type { LessonLanguage } from '../content/lesson-translations'
import { isTechnicalInspection } from '../content/technical-checks'
import { examRoadDescription, examRoute, type ExamKind, type examStagesFor } from '../learning/exam'
import { route } from '../sim/exam-road'
import { displayExamStage } from './exam'

type Stage = ReturnType<typeof examStagesFor>[number]
const el = (id:string) => document.getElementById(id)!

export function examStageInstruction(stage:Stage,language:LessonLanguage) {
  if (language === 'fi') return stage.instruction
  const copy = examBriefingText[language]
  if (isTechnicalInspection(stage.id)) return copy.inspection
  if (stage.id === examRoute.id) return copy.residential
  if (stage.id === 'koivula-rural-tour-generated-v1' || stage.id === 'koivula-rural-tour') return copy.rural
  return guidedTaskText({...stage,brief:stage.instruction},language).brief
}

export function showExamBriefing(stages:Stage[], kind:ExamKind, seed:number|undefined, language:LessonLanguage) {
  const full = kind === 'full', copy = examBriefingText[language], names = examResultText[language]
  const km = (metres:number,digits:number) => (metres/1000).toLocaleString(language,{maximumFractionDigits:digits})
  const format = el('exam-format') as HTMLSelectElement
  const directions = el('exam-directions') as HTMLSelectElement
  const briefing = el('exam-briefing')
  el('exam-format-picker').lang = briefing.lang = el('exam-itinerary').lang = language
  format.labels![0].textContent = copy.format
  format.options[0].text = names.short+' · 15 min'
  format.options[1].text = names.full+' · 45 min'
  // A browser can restore the previous selection on reload without firing change.
  format.value = kind
  el('change-exam-route').textContent = copy.redraw
  briefing.setAttribute('aria-label',copy.discussion)
  el('exam-welcome').textContent = copy.welcome
  el('exam-grading-question').textContent = copy.gradingQuestion
  el('exam-grading-answer').textContent = copy.grading
  el('exam-route-question').textContent = copy.routeQuestion
  el('exam-route-answer').textContent = full ? examStageInstruction(stages[3],language)+' '+copy.missed : copy.shortAnswer
  el('exam-ask-help').textContent = copy.askHelp
  directions.labels![0].textContent = copy.directions
  directions.options[0].text = copy.audio
  directions.options[1].text = copy.textOnly
  el('stage').textContent = copy.intro
  el('title').textContent = names[kind]
  el('description').textContent = full ? copy.fullOverview : copy.shortOverview.replace('{distance}',km(route.finish,1))
  const stops = [...route.streets,{at:route.finish,name:copy.depotBay}]
  const itinerary = full ? stages.map((stage,index)=>index===2 && seed!==undefined
    ? examRoadDescription(seed,language) : displayExamStage(stage.id,language))
    : stops.map(stop=>stop.name+' · '+km(stop.at,2)+' km')
  el('exam-itinerary').querySelector('summary')!.textContent = full ? copy.stages : copy.depotRoute
  el('exam-streets').replaceChildren(...itinerary.map(label=>{
    const row=document.createElement('li')
    row.textContent=label
    return row
  }))
  el('primary').textContent = copy.start
}
