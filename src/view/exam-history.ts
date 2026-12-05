import { examReadiness, type ExamAttempt } from '../learning/exam'
import { examResultText } from '../content/exam-result-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { newestFirst } from '../learning/history'
import { readExamAttempts, saveExamAttempt } from '../learning/progress'
import { createSelfAssessment, showExamSummary, showExamGrades, showExamPracticePacks } from './exam'
import type { FailurePackId } from '../content/failure-packs'

const el = (id: string) => document.getElementById(id)!
export function createExamHistory(openPack: (id: FailurePackId) => void, preferredLanguage:()=>LessonLanguage, openExercise:(id:string)=>void) {
  const dialog = el('history') as HTMLDialogElement
  const picker = el('history-exam') as HTMLSelectElement
  const meter = el('exam-streak') as HTMLProgressElement
  const status = el('exam-history-status')
  const pending = new Map<string, ExamAttempt>()
  let displayed = new Map<string, ExamAttempt>()
  let generation = 0

  async function persist(attempt: ExamAttempt) {
    try {
      await saveExamAttempt(attempt)
      if (pending.get(attempt.id) === attempt) pending.delete(attempt.id)
    } catch { /* Keep this attempt available for the next save. */ }
    el('exam-save-status').hidden = !pending.size
  }

  function record(attempt: ExamAttempt) {
    pending.set(attempt.id, attempt)
    void persist(attempt)
  }

  const reflection = createSelfAssessment('history-reflection', answers => {
    const attempt = displayed.get(picker.value)
    if (!attempt || attempt.answers) return
    record({ ...attempt, answers })
    void open(attempt.id)
  })
  function select() {
    const attempt = displayed.get(picker.value)
    el('history-reflection').hidden = !attempt || !!attempt.answers
    el('history-exam-detail').hidden = !attempt?.answers
    const language = preferredLanguage()
    reflection.reset()
    reflection.render(language)
    if (attempt?.answers) {
      showExamSummary(el('history-exam-summary'),attempt,language)
      showExamGrades(el('history-exam-grades'), attempt,language,id => { dialog.close(); openExercise(id) })
      showExamPracticePacks('history-practice-packs', attempt, id => { dialog.close(); openPack(id) },language)
    }
  }

  async function open(selectedId?: string) {
    const request = ++generation
    const language = preferredLanguage(), copy = examResultText[language]
    const date = new Intl.DateTimeFormat(language,{dateStyle:'short',timeStyle:'medium'})
    const heading = el('exam-history-title')
    heading.closest('section')!.lang = language
    heading.textContent = copy.history
    picker.labels![0].textContent = copy.chooseTest
    status.textContent = copy.loading
    el('exam-history-content').hidden = true
    await Promise.all([...pending.values()].map(persist))
    let stored: ExamAttempt[] = []
    let readFailed = false
    try { stored = await readExamAttempts() } catch { readFailed = true }
    if (!dialog.open || request !== generation) return
    displayed = new Map(stored.map(attempt => [attempt.id, attempt]))
    for (const [id, attempt] of pending) {
      if (!displayed.get(id)?.answers) displayed.set(id, attempt)
    }
    const rows = [...displayed.values()].sort(newestFirst)
    const streak = readFailed ? null : examReadiness(rows)
    meter.hidden = streak === null
    meter.value = streak ?? 0
    el('exam-readiness').textContent = readFailed ? copy.unavailable : streak === null ? copy.needAnswers
      : copy.streak+' · '+streak+'/3'+(streak === 3 ? ' · '+copy.reached : '')
    status.textContent = readFailed || pending.size ? copy.storageError
      : rows.length ? copy.count+' · '+rows.length : copy.empty
    el('exam-history-content').hidden = false
    el('exam-history-picker').hidden = !rows.length
    picker.replaceChildren(...rows.map(attempt => new Option(date.format(attempt.endedAt) + ' · ' + copy[attempt.kind ?? 'short'] + ' · ' +
      (!attempt.answers ? copy.pending : attempt.reason ? copy.failed : copy.passed), attempt.id)))
    if (selectedId && displayed.has(selectedId)) picker.value = selectedId
    select()
  }

  picker.addEventListener('change', select)
  dialog.addEventListener('close', () => { generation++ })
  return { open, record }
}
