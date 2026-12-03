import { examNames, examReadiness, type ExamAttempt } from '../learning/exam'
import { newestFirst } from '../learning/history'
import { readExamAttempts, saveExamAttempt } from '../learning/progress'
import { createSelfAssessment, examSummary, showExamGrades, showExamPracticePacks } from './exam'
import type { FailurePackId } from '../content/failure-packs'

const el = (id: string) => document.getElementById(id)!
const date = new Intl.DateTimeFormat('fi-FI', { dateStyle: 'short', timeStyle: 'medium' })

export function createExamHistory(practice: (id: FailurePackId) => void) {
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

  const reset = createSelfAssessment('history-reflection', answers => {
    const attempt = displayed.get(picker.value)
    if (!attempt || attempt.answers) return
    record({ ...attempt, answers })
    void open(attempt.id)
  })
  function select() {
    const attempt = displayed.get(picker.value)
    el('history-reflection').hidden = !attempt || !!attempt.answers
    el('history-exam-detail').hidden = !attempt?.answers
    reset()
    if (attempt?.answers) {
      el('history-exam-summary').textContent = examSummary(attempt)
      showExamGrades(el('history-exam-grades'), attempt)
      showExamPracticePacks('history-practice-packs', attempt, id => { dialog.close(); practice(id) })
    }
  }

  async function open(selectedId?: string) {
    const request = ++generation
    status.textContent = 'Luetaan koehistoriaa…'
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
    el('exam-readiness').textContent = readFailed ? 'Valmiusmittaria ei voitu ladata.'
      : streak === null ? 'Täydennä puuttuva itsearviointi nähdäksesi valmiusmittarin.'
      : 'Peräkkäisiä hyväksyttyjä koeajoja · ' + streak + '/3' + (streak === 3 ? ' · Tavoite saavutettu' : '')
    status.textContent = readFailed || pending.size ? 'Selaintallennus ei ole käytettävissä. Näet saatavilla olevat koeajot.'
      : rows.length ? 'Koeajoja tässä selaimessa · ' + rows.length : 'Et ole vielä ajanut koeajoa loppuun.'
    el('exam-history-content').hidden = false
    el('exam-history-picker').hidden = !rows.length
    picker.replaceChildren(...rows.map(attempt => new Option(date.format(attempt.endedAt) + ' · ' + examNames[attempt.kind ?? 'short'] + ' · ' +
      (!attempt.answers ? 'Itsearviointi kesken' : attempt.reason ? 'Hylätty' : 'Hyväksytty'), attempt.id)))
    if (selectedId && displayed.has(selectedId)) picker.value = selectedId
    select()
  }

  picker.addEventListener('change', select)
  dialog.addEventListener('close', () => { generation++ })
  return { open, record }
}
