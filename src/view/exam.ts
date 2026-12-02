import { examStages, examVerdict, type ExamStageResult } from '../learning/exam'
import { HZ } from '../sim/vehicle'

const el = (id: string) => document.getElementById(id)!

export function showExamReport(stages: ExamStageResult[], openReplay: (index: number) => void) {
  const { scores, reason } = examVerdict(stages)
  const seconds = Math.round(stages.reduce((ticks, stage) => ticks + stage.record.inputs.length, 0) / HZ)
  el('title').textContent = reason ? 'Alkuosuus hylätty' : 'Alkuosuus hyväksytty'
  el('description').textContent = (reason ?? 'Suoritit kaikki alkuosuuden tehtävät.') +
    ' Ajoaika ' + Math.floor(seconds / 60) + ' min ' + seconds % 60 + ' s.'
  el('exam-grades').replaceChildren(...scores.map(({ area, grade }) => {
    const row = document.createElement('li')
    row.textContent = area + ' · ' + (grade ?? 'Ei havaintoa')
    return row
  }))
  el('exam-runs').replaceChildren(...stages.map(({ assessment }, index) => {
    const row = document.createElement('li')
    const button = document.createElement('button')
    button.className = 'secondary'
    button.textContent = 'Katso uusinta · ' + examStages[index].title
    button.onclick = () => openReplay(index)
    row.append(button)
    for (const event of assessment.events) {
      const detail = document.createElement('p')
      detail.textContent = event.title + ' · ' + event.tip
      row.append(detail)
    }
    return row
  }))
}
