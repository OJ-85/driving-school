import { examReadinessDetails, packExamStages, type ExamAttempt, type ExamReplayArchive, type ExamReplaySummary } from '../learning/exam'
import { validExamArchive } from '../learning/exam-archive'
import { needsCollisionEngine, type Recording } from '../sim/replay'
import { prepareCollisions } from '../sim/collisions'
import { examResultText } from '../content/exam-result-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { newestFirst, unpackReplay } from '../learning/history'
import { readExamHistory, saveExamAttempt, readExamReplayIndex, readExamReplay, saveExamReplays } from '../learning/progress'
import { createSelfAssessment, showExamSummary, showExamGrades, showExamPracticePacks, showExamStages, showRuralTime } from './exam'
import type { FailurePackId } from '../content/failure-packs'
import type { RatedEvent } from '../learning/assessment'

const el = (id: string) => document.getElementById(id)!
type OpenSync = (id:string,focusId:string)=>void
export function createExamHistory(openPack: (id: FailurePackId, attemptId:string) => void, preferredLanguage:()=>LessonLanguage, openExercise:(id:string, attemptId:string, returnFocus?:string)=>void,
  play:(id:string,origin:string,record:Recording,summary:ExamReplaySummary,language:LessonLanguage,finding?:RatedEvent)=>void) {
  const dialog = el('history') as HTMLDialogElement
  const picker = el('history-exam') as HTMLSelectElement
  const selection = el('history-exam-selection')
  const resume = el('history-resume-reflection')
  const meter = el('exam-streak') as HTMLProgressElement
  const breakdown = el('exam-streak-detail')
  const streakList = breakdown.querySelector('ol')!
  const status = el('exam-history-status')
  const repair = el('history-repair-exams') as HTMLButtonElement
  const resultFile = el('history-results-file') as HTMLInputElement
  const repairStatus = el('history-repair-status')
  const replayStatus = el('history-exam-replay-status')
  const restore = el('history-exam-restore') as HTMLButtonElement
  const file = el('history-exam-file') as HTMLInputElement
  const recovery = el('history-exam-recover')
  let recover: OpenSync | undefined
  const pending = new Map<string, ExamAttempt>()
  const recordings = new Map<string,{stages:ExamReplayArchive, writing?:Promise<void>}>()
  // Recheck failed stages when returning from another replay or sync. The
  // normal history list still reads only summaries and input keys.
  const damaged = new Map<string,Set<number>>()
  let displayed = new Map<string, ExamAttempt>()
  let unfinished: ExamAttempt | undefined
  // Partial ratings belong only to this dialog. Never save them as submitted answers.
  const drafts = new Map<string, string[]>()
  let generation = 0

  function persistRecordings(id:string) {
    const entry = recordings.get(id)
    if (!entry) return
    return entry.writing ??= saveExamReplays(id,entry.stages)
      .then(() => { recordings.delete(id) })
      .catch(() => { entry.writing = undefined })
  }

  async function persist(attempt: ExamAttempt) {
    try {
      await saveExamAttempt(attempt)
      if (pending.get(attempt.id) === attempt) pending.delete(attempt.id)
      await persistRecordings(attempt.id)
    } catch { /* Keep this attempt available for the next save. */ }
    el('exam-save-status').hidden = !pending.size && !recordings.size
  }

  function record(attempt: ExamAttempt, stages?:Parameters<typeof packExamStages>[0]) {
    if (stages) recordings.set(attempt.id,{stages:packExamStages(stages)})
    pending.set(attempt.id, attempt)
    void persist(attempt)
  }

  const reflection = createSelfAssessment('history-reflection', answers => {
    const attempt = displayed.get(picker.value)
    if (!attempt || attempt.answers) return
    drafts.delete(attempt.id)
    record({ ...attempt, answers })
    void refresh(attempt.id,selection.id)
  })
  el('history-reflection').addEventListener('change', () => {
    drafts.set(picker.value, reflection.draft())
  })
  function chooseAttempt(attempt: ExamAttempt) {
    picker.value = attempt.id
    void select(selection.id)
    if (!attempt.answers) reflection.focusNext()
  }
  resume.addEventListener('click', () => { if (unfinished) chooseAttempt(unfinished) })

  function examLabel(attempt:ExamAttempt,language:LessonLanguage) {
    const copy = examResultText[language]
    return copy[attempt.kind ?? 'short'] + ' · ' + (!attempt.answers ? copy.pending : attempt.reason ? copy.failed : copy.passed)
  }

  repair.onclick = () => resultFile.click()
  function startRequest() {
    repair.disabled = false
    repairStatus.hidden = true
    return ++generation
  }
  async function repairResults(backup:File,ids:ReadonlySet<string>) {
    const request = generation, selected = picker.value
    const current = () => dialog.open && request === generation && selected === picker.value
    const copy = examResultText[preferredLanguage()]
    repair.disabled = true
    repairStatus.hidden = false
    repairStatus.textContent = copy.repairReading
    let writing = false
    try {
      const {readResultBackup,restoreResults} = await import('../learning/exam-backup')
      const results = readResultBackup(JSON.parse(await backup.text()),ids)
      if (!current()) return
      writing = true
      const count = await restoreResults(results,current)
      if (!current()) return
      if (count) return refresh(selected || undefined,undefined,count)
      repairStatus.textContent = copy.repairInvalid
    } catch {
      if (current()) repairStatus.textContent = writing ? copy.repairFailed : copy.repairInvalid
    } finally {
      if (current()) {
        repair.disabled = false
        repair.focus()
      }
    }
  }

  async function restoreBackup(attempt:ExamAttempt,index:number,backup:File) {
    const request = startRequest()
    const current = () => dialog.open && request === generation && picker.value === attempt.id
    const copy = examResultText[preferredLanguage()]
    restore.disabled = true
    replayStatus.textContent = copy.backupReading
    let writing = false
    try {
      const {readExamBackup,restoreExamRecordings} = await import('../learning/exam-backup')
      const stages = readExamBackup(JSON.parse(await backup.text()),attempt)
      if (!current()) return
      if (!stages) {
        replayStatus.textContent = copy.backupInvalid
        return
      }
      writing = true
      await restoreExamRecordings(attempt,stages)
      if (current()) await select('saved-exam-run-'+index,true)
    } catch {
      if (current()) replayStatus.textContent = writing ? copy.backupFailed : copy.backupInvalid
    } finally {
      if (current()) {
        restore.disabled = false
        restore.focus()
      }
    }
  }
  async function select(focusId?:string,restored=false) {
    const request = startRequest()
    const section = el('history-exam-stages'), list = el('history-exam-runs')
    replayStatus.textContent = ''
    replayStatus.classList.remove('restored')
    restore.hidden = true
    restore.disabled = false
    restore.onclick = null
    file.onchange = null
    recovery.hidden = true
    recovery.onclick = null
    section.hidden = true
    list.replaceChildren()
    el('history-exam-evidence').replaceChildren()
    const attempt = displayed.get(picker.value)
    el('history-reflection').hidden = !attempt || !!attempt.answers
    el('history-exam-detail').hidden = !attempt?.answers
    const language = preferredLanguage()
    resume.hidden = !unfinished || unfinished.id === picker.value
    streakList.querySelectorAll('button').forEach(button => {
      if (button.value === picker.value) button.setAttribute('aria-current','true')
      else button.removeAttribute('aria-current')
    })
    selection.textContent = attempt ? examLabel(attempt,language) : ''
    reflection.reset(attempt?.answers ? undefined : drafts.get(picker.value))
    reflection.render(language)
    if (attempt?.answers) {
      const copy = examResultText[language]
      const missing = (message:string,index:number) => {
        replayStatus.textContent = message+' '+copy.backupHelp
        restore.hidden = false
        restore.textContent = copy.restore
        restore.onclick = () => file.click()
        file.onchange = () => {
          const chosen = file.files?.[0]
          file.value = ''
          if (chosen && dialog.open) void restoreBackup(attempt,index,chosen)
        }
        if (!recover) return
        replayStatus.textContent += ' '+copy.recoverHelp
        recovery.textContent = copy.recover
        recovery.hidden = false
        recovery.onclick = () => recover?.(attempt.id,'saved-exam-run-'+index)
      }
      showExamSummary(el('history-exam-summary'),attempt,language)
      const linkImprovements = showExamGrades(el('history-exam-grades'), attempt,language,(id,focus) => {
        dialog.close()
        openExercise(id,attempt.id,focus)
      })
      showExamPracticePacks('history-practice-packs', attempt, id => { dialog.close(); openPack(id,attempt.id) },language)
      if (focusId === selection.id) {
        selection.focus()
        selection.scrollIntoView({block:'center'})
        focusId = undefined
      }
      try {
        const pendingStages = recordings.get(attempt.id)?.stages
        const {summaries:stages,available} = pendingStages
          ? {summaries:pendingStages.map(stage => stage.summary),available:undefined}
          : await readExamReplayIndex(attempt.id)
        if (!dialog.open || request !== generation) return
        if (!stages || !validExamArchive({attempt,summaries:stages,inputs:new Map()})) {
          missing(stages === undefined ? copy.noRecording : copy.damagedRecording,0)
          if (focusId) replayStatus.focus()
          return
        }
        for(const {ticks,assistedTicks} of stages) {
          if(ticks!==undefined && assistedTicks!==undefined) showRuralTime(el('history-exam-summary'),language,ticks,assistedTicks)
        }
        if (available) {
          const suspect = damaged.get(attempt.id)
          for (const i of suspect ?? []) {
            const replay = await readExamReplay(attempt.id,i)
            if (!dialog.open || request !== generation) return
            if (replay !== undefined && !validExamArchive({attempt,summaries:stages,inputs:new Map([[i,replay]])}))
              available.delete(i)
            else suspect?.delete(i)
          }
          const index = stages.findIndex((_,i) => !available.has(i))
          if (index >= 0) missing(suspect?.size ? copy.damagedRecording : available.size ? copy.partialRecording : copy.noRecording,index)
        }
        section.querySelector('h4')!.textContent = copy.tasks
        const views = stages.map((summary,index) => {
          const original = summary.assessment.events
          const events = language === 'fi' ? original : original.map((event,i) => ({...event,...summary[language][i]}))
          return {scenarioId:summary.scenarioId,assessment:summary.assessment,events,available:available?.has(index) ?? true}
        })
        const playStage = (index:number,origin:string,finding?:RatedEvent) =>
          void openReplay(attempt,index,origin,stages,language,finding)
        linkImprovements(views,playStage)
        showExamStages(list,'saved-exam-run',views,language,playStage)
        section.hidden = false
        if (restored && restore.hidden) {
          replayStatus.classList.add('restored')
          replayStatus.textContent = copy.backupRestored
        }
        if (focusId) (document.getElementById(focusId) ?? (replayStatus.textContent ? replayStatus : selection)).focus()
      } catch {
        if (request === generation) replayStatus.textContent = examResultText[language].replayError
      }
    }
  }

  async function openReplay(attempt:ExamAttempt,index:number,origin:string,summaries:ExamReplaySummary[],language:LessonLanguage,finding?:RatedEvent) {
    const request = startRequest()
    const {id} = attempt
    try {
      const saved = recordings.get(id)?.stages[index]?.replay ?? await readExamReplay(id,index)
      if (!dialog.open || request !== generation) return
      // Another tab can remove a recording after the history list opened.
      if (saved === undefined) return select(replayStatus.id)
      if (!validExamArchive({attempt,summaries,inputs:new Map([[index,saved]])})) {
        const suspect = damaged.get(id) ?? new Set<number>()
        damaged.set(id,suspect.add(index))
        return select(replayStatus.id)
      }
      if (needsCollisionEngine(saved.version)) await prepareCollisions()
      if (!dialog.open || request !== generation) return
      play(id,origin,unpackReplay(saved),summaries[index],language,finding)
      dialog.close()
      el('play').focus()
    } catch {
      if (request === generation) {
        replayStatus.textContent = examResultText[language].replayError
        replayStatus.focus()
      }
    }
  }

  async function refresh(selectedId?: string,focusId?:string,repaired=0) {
    const request = startRequest()
    const language = preferredLanguage(), copy = examResultText[language]
    const date = new Intl.DateTimeFormat(language,{dateStyle:'short',timeStyle:'medium'})
    const heading = el('exam-history-title')
    heading.closest('section')!.lang = language
    heading.textContent = copy.history
    picker.labels![0].textContent = copy.chooseTest
    status.textContent = copy.loading
    el('exam-history-content').hidden = true
    resultFile.onchange = null
    await Promise.all([
      ...[...recordings.keys()].filter(id => !pending.has(id)).map(persistRecordings),
      ...[...pending.values()].map(persist),
    ])
    el('exam-save-status').hidden = !pending.size && !recordings.size
    let history: Awaited<ReturnType<typeof readExamHistory>> | undefined
    let readFailed = false
    try { history = await readExamHistory() } catch { readFailed = true }
    if (!dialog.open || request !== generation) return
    displayed = new Map(history?.attempts.map(attempt => [attempt.id, attempt]))
    for (const [id, attempt] of pending) {
      if (!displayed.get(id)?.answers) displayed.set(id, attempt)
    }
    const rows = [...displayed.values()].sort(newestFirst)
    const {streak,ids:streakIds} = readFailed ? {streak:null,ids:[]} : examReadinessDetails(rows,history?.latestDamage)
    meter.hidden = typeof streak !== 'number'
    meter.value = typeof streak === 'number' ? streak : 0
    el('exam-readiness').textContent = readFailed ? copy.unavailable : streak === 'damaged' ? copy.unknownStreak : streak === null ? copy.needAnswers
      : copy.streak+' · '+streak+'/3'+(streak === 3 ? ' · '+copy.reached : '')
    status.textContent = readFailed || pending.size || recordings.size ? copy.storageError
      : history?.latestDamage !== undefined ? copy.partialHistory
      : rows.length ? copy.count+' · '+rows.length : copy.empty
    el('exam-history-content').hidden = false
    const ids = history?.damagedIds
    repair.hidden = el('history-repair-help').hidden = !ids?.size
    if (ids?.size) {
      repair.textContent = copy.repairResults
      el('history-repair-help').textContent = copy.repairHelp
      resultFile.onchange = () => {
        const chosen = resultFile.files?.[0]
        resultFile.value = ''
        if (chosen && dialog.open) void repairResults(chosen,ids)
      }
    }
    el('exam-history-picker').hidden = !rows.length
    unfinished = rows.find(attempt => !attempt.answers)
    if (unfinished) resume.textContent = [copy.resumeReflection,copy[unfinished.kind ?? 'short'],date.format(unfinished.endedAt)].join(' · ')
    const label = (attempt:ExamAttempt) => date.format(attempt.endedAt) + ' · ' + examLabel(attempt,language)
    picker.replaceChildren(...rows.map(attempt => new Option(label(attempt), attempt.id)))
    breakdown.hidden = !streakIds.length && streak !== 'damaged'
    breakdown.querySelector('summary')!.textContent = copy.streakTests
    breakdown.querySelector('p')!.textContent = copy.streakHelp
    streakList.replaceChildren(...streakIds.map(id => {
      const attempt = displayed.get(id)!
      const item = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'secondary'
      button.value = id
      button.textContent = label(attempt)
      button.onclick = () => chooseAttempt(attempt)
      item.append(button)
      return item
    }))
    if (streak === 'damaged') {
      const gap = document.createElement('li')
      gap.textContent = copy.streakGap
      streakList.append(gap)
    }
    if (selectedId) {
      // Another tab may have removed the result during practice. Never present
      // the most recent attempt as if it were the one the learner came from.
      picker.value = selectedId
      if (!displayed.has(selectedId)) {
        picker.selectedIndex = -1
        if (!readFailed) status.textContent = copy.missingTest
        status.focus()
      }
    }
    const selectionReady = select(focusId)
    if (repaired) {
      repairStatus.hidden = false
      repairStatus.textContent = copy.resultsRepaired+' · '+repaired
      repairStatus.focus()
    }
    await selectionReady
  }

  picker.addEventListener('change', () => void select())
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    generation++
    drafts.clear()
  })
  return {
    open(selectedId?: string,focusId?:string) {
      // Start a new visit even if the previous close event is still queued.
      drafts.clear()
      return refresh(selectedId,focusId)
    },
    record,
    enableRecovery(openSync:OpenSync) { recover = openSync },
    refreshRecovery(id:string,focusId:string) {
      // Settings may have closed before the repair finished. Respect any
      // later selection or keyboard navigation while the sync was in flight.
      if (!dialog.open || picker.value !== id || el('exam-history-content').hidden) return
      const active = document.activeElement
      const target = active === replayStatus || active === recovery ? focusId
        : el('history-exam-runs').contains(active) || el('history-exam-evidence').contains(active) ? active?.id : undefined
      void select(target)
    },
  }
}
