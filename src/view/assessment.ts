import { examFailure, weakestScore, type assess } from '../learning/assessment'
import { attemptScore } from '../learning/history'
import { driveHistoryText } from '../content/drive-history-text'
import { exerciseChoices } from './exercises'
import { assessmentText } from '../content/assessment-translations'
import { guidedTaskText } from '../content/guided-task-translations'
import type { LessonLanguage } from '../content/lesson-translations'

const el = (id: string) => document.getElementById(id)!


export function appendRetryGrade(evidence: HTMLElement, score: ReturnType<typeof attemptScore>, language: LessonLanguage, clipId?:string, title?: HTMLElement) {
  const copy = clipId ? driveHistoryText[language].clip : driveHistoryText[language]
  const line = document.createElement('span')
  line.className = 'retry-grade'
  line.lang = language
  line.textContent = score.grade ? copy.retry + ' · ' + score.grade + '/5 · ' : copy.noRetryGrade
  if (score.worst) line.append(title ?? score.worst.title)
  evidence.append(line)
}

export function showAssessment(report: ReturnType<typeof assess>, replay: boolean, language: LessonLanguage = 'fi', current?: string, start?: number, clipId?:string) {
  const copy = assessmentText[language]
  const panel = el('assessment') as HTMLDetailsElement
  panel.open = !replay
  panel.querySelector('summary')!.textContent = copy.heading
  el('grade-note-text').textContent = copy.note
  el('grade-note-source').textContent = copy.source
  const scores = report.scores.map(row => attemptScore(row, report.events, start))
  el('area-grades').replaceChildren(...report.scores.map((row, i) => {
    const group = document.createElement('div')
    const name = document.createElement('dt')
    const grade = document.createElement('strong')
    grade.textContent = row.grade ? row.grade + '/5' : '–'
    name.append(copy.areas[row.area], grade)
    const evidence = document.createElement('dd')
    evidence.textContent = row.worst ? row.worst.title : row.strength ? copy.strength + ' · ' + row.strength : copy.none
    if (scores[i] !== row) {
      evidence.prepend(driveHistoryText[language].wholeDrive + ' · ')
      appendRetryGrade(evidence, scores[i], language, clipId)
    }
    // Areas this exercise did not measure stay listed but recede, so the graded ones stand out.
    group.classList.toggle('unassessed', !row.grade && !row.worst)
    group.append(name, evidence)
    return group
  }))
  const criterion = examFailure(report.scores.map(score => score.grade), report.events.some(e => e.severity === 'vaaratilanne'), false, language)
  el('grade-criterion').hidden = !criterion
  el('grade-criterion').textContent = criterion && copy.criterion + ' · ' + criterion
  const resumed = start !== undefined && start > 0
  const weakest = resumed ? weakestScore(scores) : report.weakest
  const tip = weakest?.worst
  el('improvement').hidden = !tip
  el('improvement').textContent = tip ? copy.improvement + ' · ' + tip.tip : ''
  const suggestion = el('suggested-practice')
  // Suggesting the exercise that was just driven is no next step; the retry button covers it.
  const suggested = resumed ? weakest?.practiceId : report.suggestion
  const task = suggested && suggested !== current && exerciseChoices.find(item => item.id === suggested)
  suggestion.hidden = !tip || replay || !task
  if (task) {
    suggestion.dataset.exercise = task.id
    suggestion.textContent = copy.practise + ' · ' + guidedTaskText(task, language).title
  } else delete suggestion.dataset.exercise
  return tip
}
