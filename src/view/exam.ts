import { examStageTitle, recommendedExamPacks, type ExamAttempt, type ExamStageResult, type SelfAssessment } from '../learning/exam'
import { failurePacks, type FailurePackId } from '../content/failure-packs'
import { areas, translateSavedAssessment, type Area, type Grade } from '../learning/assessment'
import { inspectionText } from '../content/inspection-language'
import type { LessonLanguage } from '../content/lesson-translations'
import { progressCopy } from './lesson-progress-copy'
import { HZ } from '../sim/vehicle'

const el = (id: string) => document.getElementById(id)!

export function createSelfAssessment(id: string, submit: (answers: SelfAssessment) => void) {
  const form = el(id) as HTMLFormElement
  const fields = form.querySelector('div')!
  const ratings = ['1 · Tarvitsen paljon harjoitusta', '2', '3', '4', '5 · Hallitsen itsenäisesti']
  const inputs = areas.map((area, index) => {
    const label = document.createElement('label')
    label.textContent = area
    const select = document.createElement('select')
    select.id = id + '-rating-' + index
    label.htmlFor = select.id
    select.required = true
    select.add(new Option('Valitse arvio', ''))
    ratings.forEach((text, index) => select.add(new Option(text, String(index + 1))))
    select.add(new Option('En osaa arvioida', 'unsure'))
    fields.append(label, select)
    return select
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
    const answers = new Map<Area, Grade | null>()
    inputs.forEach((select, index) => {
      answers.set(areas[index], select.value === 'unsure' ? null : Number(select.value) as Grade)
    })
    submit(answers)
  })
  return () => form.reset()
}

export function examSummary(attempt: ExamAttempt) {
  const seconds = Math.round(attempt.ticks / HZ)
  return (attempt.reason ?? 'Suoritit koko koeajon.') +
    ' Ajoaika ' + Math.floor(seconds / 60) + ' min ' + seconds % 60 + ' s.' + (attempt.route ? ' Reitti: '+attempt.route.description+'.' : '')
}

export function showExamGrades(body: HTMLElement, attempt: ExamAttempt) {
  body.replaceChildren(...attempt.scores.map(({ area, grade }) => {
    const row = document.createElement('tr')
    const label = document.createElement('th')
    label.scope = 'row'
    label.textContent = area
    row.append(label)
    row.insertCell().textContent = String(attempt.answers?.get(area) ?? 'En osaa arvioida')
    row.insertCell().textContent = String(grade ?? 'Ei havaintoa')
    return row
  }))
}

export function showExamPracticePacks(id: string, attempt: ExamAttempt, open: (id: FailurePackId) => void) {
  const packs = recommendedExamPacks(attempt)
  const section = el(id)
  section.hidden = !packs.length
  section.querySelector('h3, h4')!.textContent = attempt.practicePacks?.length
    ? 'Harjoittele hylkäyksen jälkeen' : 'Harjoituksia tallennetun koeajon arvion perusteella'
  section.querySelector('div')!.replaceChildren(...packs.map(pack => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'secondary'
    button.textContent = failurePacks[pack].title + ' · ' + failurePacks[pack].exercises.length + ' harjoitusta'
    button.onclick = () => open(pack)
    return button
  }))
}

export function showExamReport(stages: ExamStageResult[], attempt: ExamAttempt, openReplay: (index: number) => void, practice: (id: FailurePackId) => void, language:LessonLanguage = 'fi') {
  el('title').textContent = attempt.reason ? 'Koeajo hylätty' : 'Koeajo hyväksytty'
  el('description').textContent = examSummary(attempt)
  showExamGrades(el('exam-grades'), attempt)
  showExamPracticePacks('exam-practice-packs', attempt, practice)
  el('exam-runs').replaceChildren(...stages.map(({ assessment, record, inspection }, index) => {
    const row = document.createElement('li')
    const button = document.createElement('button')
    button.className = 'secondary'
    button.textContent = 'Katso uusinta · ' + (examStageTitle(record.scenarioId) ?? record.scenarioId)
    button.onclick = () => openReplay(index)
    row.append(button)
    if (inspection && language !== 'fi') {
      row.lang = language
      button.textContent = progressCopy[language].review+' · '+inspectionText[language].examTitle
    }
    const report = inspection ? translateSavedAssessment(assessment,inspection,language) : assessment
    for (const event of report.events) {
      const detail = document.createElement('p')
      detail.textContent = event.title + ' · ' + event.tip
      row.append(detail)
    }
    return row
  }))
}
