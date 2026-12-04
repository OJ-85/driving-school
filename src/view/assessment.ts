import { examFailure, type assess } from '../learning/assessment'
import { exerciseChoices } from './exercises'
import { assessmentText } from '../content/assessment-translations'
import { guidedTaskText } from '../content/guided-task-translations'
import type { LessonLanguage } from '../content/lesson-translations'

const el = (id: string) => document.getElementById(id)!


export function showAssessment(report: ReturnType<typeof assess>, replay: boolean, language: LessonLanguage = 'fi') {
  const copy = assessmentText[language]
  const panel = el('assessment') as HTMLDetailsElement
  panel.open = !replay
  panel.querySelector('summary')!.textContent = copy.heading
  el('grade-note-text').textContent = copy.note
  el('grade-note-source').textContent = copy.source
  el('area-grades').replaceChildren(...report.scores.map(row => {
    const group = document.createElement('div')
    const name = document.createElement('dt')
    const grade = document.createElement('strong')
    grade.textContent = row.grade ? row.grade + '/5' : '–'
    name.append(copy.areas[row.area], grade)
    const evidence = document.createElement('dd')
    evidence.textContent = row.worst ? row.worst.title : row.strength ? copy.strength + ' · ' + row.strength : copy.none
    group.append(name, evidence)
    return group
  }))
  const criterion = examFailure(report.scores.map(score => score.grade), report.events.some(e => e.severity === 'vaaratilanne'), false, language)
  el('grade-criterion').hidden = !criterion
  el('grade-criterion').textContent = criterion && copy.criterion + ' · ' + criterion
  const tip = report.weakest?.worst
  el('improvement').hidden = !tip
  el('improvement').textContent = tip ? copy.improvement + ' · ' + tip.tip : ''
  const suggestion = el('suggested-practice')
  suggestion.hidden = !tip || replay
  if (report.suggestion) {
    const id = report.suggestion
    suggestion.dataset.exercise = id
    const task = exerciseChoices.find(item => item.id === id)!
    suggestion.textContent = copy.practise + ' · ' + guidedTaskText(task, language).title
  } else delete suggestion.dataset.exercise
}
