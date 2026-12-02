import { examFailure, type assess } from '../learning/assessment'
import { exerciseChoices } from './exercises'

const el = (id: string) => document.getElementById(id)!


export function showAssessment(report: ReturnType<typeof assess>, replay: boolean) {
  const panel = el('assessment') as HTMLDetailsElement
  panel.open = !replay
  el('area-grades').replaceChildren(...report.scores.map(row => {
    const group = document.createElement('div')
    const name = document.createElement('dt')
    const grade = document.createElement('strong')
    grade.textContent = row.grade ? row.grade + '/5' : '–'
    name.append(row.area, grade)
    const evidence = document.createElement('dd')
    evidence.textContent = row.worst ? row.worst.title : row.strength ? 'Vahvuus · ' + row.strength : 'Ei arviointinäyttöä'
    group.append(name, evidence)
    return group
  }))
  const criterion = examFailure(report.scores.map(score => score.grade), report.events.some(e => e.severity === 'vaaratilanne'), false)
  el('grade-criterion').hidden = !criterion
  el('grade-criterion').textContent = criterion && 'Koeajon hylkäysperuste · ' + criterion
  const tip = report.weakest?.worst
  el('improvement').hidden = !tip
  el('improvement').textContent = tip ? 'Kehityskohde · ' + tip.tip : ''
  const suggestion = el('suggested-practice')
  suggestion.hidden = !tip || replay
  if (report.suggestion) {
    const id = report.suggestion
    suggestion.dataset.exercise = id
    suggestion.textContent = 'Harjoittele · ' + exerciseChoices.find(item => item.id === id)!.title
  } else delete suggestion.dataset.exercise
}
