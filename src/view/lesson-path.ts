import { preferenceKeys } from '../controls/storage-keys'
import { examPreparation, lessonPath, lessons, nextTaskIndex, passedDrive, preparationLessons, resumeIndex, skipKey, taskKey, type Lesson } from '../learning/lessons'
import { readFinishedExercises, readProgress, savePassedTask } from '../learning/progress'
import { cleanFinish, type DriveReport } from '../learning/history'
import { createEasBriefing } from './eas-briefing'
import { createLessonPicker } from './lesson-picker'
import { lessonArea, lessonOverview } from '../content/lesson-translations'
import { guidedTaskText, type GuidedTask } from '../content/guided-task-translations'
import { progressCopy } from './lesson-progress-copy'
import { riskLessons } from '../content/risk-lessons'
import { lessonExtras } from '../content/lesson-extras'
import type { DriveFrame } from '../sim/vehicle'

export type Mode = 'ready' | 'drive' | 'paused' | 'self-assessment' | 'result' | 'replay'
const el = (id: string) => document.getElementById(id)!

export function createLessonPath(choices: GuidedTask[], selectExercise: (id?: string, planLesson?: number, practiceSeed?: number) => void) {
  const picker = createLessonPicker(() => {
    updateOptions()
    renderProgress()
  })
  const selector = picker.selector
  const showBriefing = createEasBriefing()
  const goal = el('lesson-goal')
  const seriesPicker = el('lesson-series') as HTMLSelectElement
  const preference = preferenceKeys.series
  try { if (localStorage.getItem(preference) === 'risk') seriesPicker.value = 'risk' } catch { /* Session-only selection. */ }
  const activeSeries = () => seriesPicker.value === 'risk' ? riskLessons : lessons
  const guided = el('guided-mode') as HTMLButtonElement
  const solo = el('solo-mode')
  const advance = el('continue-lesson') as HTMLButtonElement
  const back = el('return-lesson')
  const examLesson = el('exam-lesson')
  const lessonExam = el('lesson-exam')
  const skipPanel = el('lesson-skip') as HTMLDetailsElement
  const skip = el('skip-lesson') as HTMLButtonElement
  const exercises = new Map(choices.map(choice => [choice.id, choice]))
  const passed = new Set<string>()
  /** Exercises with a saved clean finish, shown as done in a lesson's extra practice. */
  const finishedExercises = new Set<string>()
  let lesson: Lesson | undefined
  let index = 0
  // Keep the return point separate from the active lesson so an optional
  // drive can never pass the task the learner came from.
  let extraOrigin: { lesson: Lesson, index: number, id: string } | undefined
  let storageError: 'readError' | 'skipError' | undefined

  let mode: Mode = 'ready'
  let clean = false
  let finishedWithNotes = false
  let rewoundDrive = false
  function updateOptions() {
    picker.update(activeSeries(), passed, lesson)
  }
  function updateReading() {
    const language = picker.language()
    goal.lang = language
    if (lesson) picker.updateSkip(lesson.number)
    if (lesson && !goal.hidden) goal.textContent = lessonOverview(lesson, language).goal
    showBriefing(!goal.hidden && index === 0 ? lesson?.number : undefined, language)
  }
  function selectTask(item: Lesson, step: number) {
    extraOrigin = undefined
    lesson = item
    index = step
    // A skipped lesson can be reopened from the exam briefing. Keep that
    // choice until the learner moves on, without changing its completion.
    try {
      if (passed.has(skipKey(item))) localStorage.setItem(preferenceKeys.revisitedLesson, String(item.number))
      else localStorage.removeItem(preferenceKeys.revisitedLesson)
    } catch { /* Continue without a saved selection. */ }
    skipPanel.open = false
    selector.value = String(item.number)
    selectExercise()
  }
  function openLesson(item: Lesson) {
    const resume = resumeIndex(item, passed)
    selectTask(item, Math.max(0, resume))
  }

  updateOptions()
  // The lesson tab stays usable while progress loads; a click then opens the lesson once it is known.
  let loading = true
  let progressUnavailable = false
  let openWhenLoaded = false
  guided.setAttribute('aria-busy', 'true')
  const chosenMode = () => { try { return localStorage.getItem(preferenceKeys.learningMode) } catch { return 'unknown' } }
  const rememberMode = (value: 'solo' | 'guided') => { try { localStorage.setItem(preferenceKeys.learningMode, value) } catch { /* Session-only choice. */ } }
  readFinishedExercises().then(ids => {
    ids.forEach(id => finishedExercises.add(id))
    if (lesson && mode === 'ready') renderProgress()
  }).catch(() => { /* Extras then show without done marks. */ })
  readProgress().then(stored => {
    stored.forEach(key => passed.add(key))
    updateOptions()
  }).catch(() => {
    progressUnavailable = true
    storageError = 'readError'
  }).finally(() => {
    loading = false
    renderPreparation()
    guided.removeAttribute('aria-busy')
    // Only restore the path while the initial menu is still untouched.
    const saved = chosenMode()
    const guidedStart = saved === 'guided' || (saved === null && !navigator.webdriver)
    if (openWhenLoaded) resumeSeries()
    else if (guidedStart && !storageError && !startupChanged && mode === 'ready' && !lesson && solo.getAttribute('aria-pressed') === 'true') resumeSeries(false)
  })

  let startupChanged = false
  el('exercise').addEventListener('change', () => { startupChanged = true })
  function resumeSeries(focus = true) {
    const path = lessonPath(passed, activeSeries())
    let revisited: string | null = null
    try { revisited = localStorage.getItem(preferenceKeys.revisitedLesson) } catch { /* Use progress alone. */ }
    const selected = path.find(entry => entry.status === 'skipped' && String(entry.lesson.number) === revisited)
    openLesson((selected ?? path.find(entry => entry.status === 'open') ?? path.find(entry => entry.status === 'skipped') ?? path[0]).lesson)
    if (focus) selector.focus()
  }
  function returnToLesson() {
    if (!extraOrigin) return
    const origin = extraOrigin
    rememberMode('guided')
    selectTask(origin.lesson, origin.index)
    const extras = el('lesson-extras') as HTMLDetailsElement
    extras.open = true
    extras.querySelector<HTMLButtonElement>(`button[data-exercise="${origin.id}"]`)?.focus()
  }
  back.addEventListener('click', returnToLesson)
  guided.addEventListener('click', () => {
    if (extraOrigin) return returnToLesson()
    rememberMode('guided')
    if (loading) openWhenLoaded = true
    else if (!lesson) resumeSeries()
  })
  solo.addEventListener('click', () => {
    rememberMode('solo')
    startupChanged = true
    openWhenLoaded = false
  })
  function rememberSeries() {
    try { localStorage.setItem(preference, seriesPicker.value) } catch { /* Session-only selection. */ }
    updateOptions()
  }
  seriesPicker.addEventListener('change', () => {
    rememberSeries()
    resumeSeries()
  })
  examLesson.addEventListener('click', () => {
    const { next } = examPreparation(passed)
    if (!next || loading || progressUnavailable) return
    rememberMode('guided')
    seriesPicker.value = 'basic'
    rememberSeries()
    openLesson(next)
    el('title').focus()
  })
  function openStandalone(id?: string, planLesson?: number, practiceSeed?: number) {
    extraOrigin = undefined
    showStandalone(id, planLesson, practiceSeed)
  }
  function showStandalone(id?: string, planLesson?: number, practiceSeed?: number) {
    startupChanged = true
    openWhenLoaded = false
    lesson = undefined
    selectExercise(id, planLesson, practiceSeed)
    el('exercise').focus()
  }
  solo.addEventListener('click', () => {
    if (lesson) openStandalone()
  })
  selector.addEventListener('change', () => {
    const option = selector.selectedOptions[0]
    if (!option || option.disabled) { updateOptions(); return }
    openLesson(activeSeries()[selector.selectedIndex])
  })
  skip.addEventListener('click', async () => {
    if (!lesson || skip.disabled || skipPanel.hidden || el('lesson-outline').hidden) return
    const current = lesson, key = skipKey(current)
    skip.disabled = true
    try { await savePassedTask(key) }
    catch {
      storageError = 'skipError'
      el('storage-notice').textContent = progressCopy[picker.language()].skipError
      el('storage-notice').hidden = !lesson
    } finally { skip.disabled = false }
    passed.add(key)
    updateOptions()
    if (lesson === current && !el('lesson-outline').hidden) {
      const series = activeSeries()
      const next = series[series.indexOf(current) + 1]
      // Skipping the final lesson isn't a request to revisit it.
      if (next) openLesson(next)
      else resumeSeries(false)
      selector.focus()
    }
  })
  advance.addEventListener('click', () => {
    if (!lesson) return
    const step = nextTaskIndex(lesson, index, passed)
    if (step !== undefined) selectTask(lesson, step)
    else {
      const series = activeSeries()
      const next = series[series.indexOf(lesson) + 1]
      if (next) openLesson(next)
    }
    focusTask()
  })
  function focusTask() {
    el('title').focus({ preventScroll: true })
    const panel = el('drive-panel')
    const heading = el('lesson-picker')
    if (getComputedStyle(panel).overflowY === 'auto') {
      // Keep the task and briefing in view without scrolling the page header away.
      panel.scrollTop += heading.getBoundingClientRect().top - panel.getBoundingClientRect().top - 12
    } else heading.scrollIntoView({block:'start',behavior:'instant'})
  }

  function renderPreparation() {
    const language = picker.language()
    const copy = progressCopy[language]
    const hint = el('exam-readiness-hint')
    const { done, next } = examPreparation(passed)
    hint.hidden = loading || !next
    examLesson.hidden = hint.hidden || progressUnavailable
    if (!hint.hidden && next) {
      el('exam-preparation').textContent = progressUnavailable ? copy.readError : copy.preparation(done)
      examLesson.textContent = copy.lesson + ' ' + next.number + ' · ' + lessonOverview(next, language).title
    }
    lessonExam.hidden = mode !== 'result' || !clean || !!next || !lesson || !preparationLessons.includes(lesson)
    lessonExam.lang = language
    lessonExam.textContent = copy.exam
  }

  function renderProgress() {
    renderPreparation()
    const picking = mode === 'ready' || mode === 'result'
    solo.setAttribute('aria-pressed', String(!lesson))
    guided.setAttribute('aria-pressed', String(!!lesson))
    el('learning-mode').hidden = !picking
    el('exercise-picker').hidden = !picking || !!lesson
    el('lesson-picker').hidden = !picking || !lesson
    el('lesson-outline').hidden = !picking || !lesson
    advance.hidden = true
    goal.hidden = !lesson || mode !== 'ready'
    updateReading()
    const language = picker.language()
    const copy = progressCopy[language]
    back.hidden = !picking || !extraOrigin
    if (extraOrigin) {
      back.lang = language
      back.textContent = copy.backToLesson + ' ' + extraOrigin.lesson.number
    }
    const notice = el('storage-notice')
    notice.hidden = !lesson || !storageError
    if (storageError) {
      notice.lang = language
      notice.textContent = copy[storageError]
    }
    // Shared controls also serve standalone drives. Each mode owns the language of its text.
    for (const id of ['stage', 'title', 'description', 'primary', 'review']) el(id).removeAttribute('lang')
    const review = el('review')
    review.textContent = lesson ? copy.review : progressCopy.fi.review
    if (!lesson) return
    const current = lesson
    const overview = lessonOverview(current, language)
    const total = current.tasks.length
    const task = current.tasks[index]
    const taskLabel = copy.task + ' ' + (index + 1) + '/' + total
    const lessonLabel = copy.lesson + ' ' + current.number
    const primary = el('primary')
    primary.lang = review.lang = language
    if (!picking) {
      if (mode === 'drive') {
        el('stage').lang = language
        el('stage').textContent = lessonLabel + ' · ' + taskLabel
        el('description').lang = language
        if (task.id.startsWith('course-')) {
          el('title').textContent = lessonArea({area: 'Harjoitusrata'}, language)
          el('title').lang = language
        }
        primary.textContent = copy.pause
      } else if (mode === 'paused') primary.textContent = copy.resume
      else if (mode === 'replay') primary.textContent = copy.toResults
      return
    }

    const pending = resumeIndex(current, passed)
    skipPanel.hidden = passed.has(skipKey(current)) || pending < 0
    const outline = el('lesson-outline')
    outline.lang = language
    outline.setAttribute('aria-label', copy.outline)
    const done = current.tasks.filter((_, i) => passed.has(taskKey(current, i))).length
    el('lesson-progress').textContent = copy.tasks + ' · ' + done + '/' + total + ' ' + copy.countDone
    el('lesson-tasks').replaceChildren(...current.tasks.map(({id,entryKmh}, i) => {
      const item = document.createElement('li')
      if (i === index) item.setAttribute('aria-current', 'step')
      const text = guidedTaskText(exercises.get(id)!, language)
      const completed = passed.has(taskKey(current, i))
      const label = text.title + (entryKmh ? ' · ' + entryKmh + ' km/h' : '')
      if (i !== index && (completed || i === pending)) {
        const choose = document.createElement('button')
        choose.type = 'button'
        choose.className = 'secondary'
        choose.textContent = label + ' · ' + (completed ? copy.repeat : copy.resumeTask + ' ' + (i + 1))
        choose.onclick = () => {
          selectTask(current, i)
          focusTask()
        }
        item.append(choose)
      } else item.textContent = label + (completed ? ' · ' + copy.doneItem : '')
      return item
    }))
    const extras = el('lesson-extras') as HTMLDetailsElement
    const extraIds = (lessonExtras[current.number] ?? []).filter(id => exercises.has(id))
    extras.hidden = !extraIds.length
    extras.querySelector('summary')!.textContent = copy.extras
    extras.querySelector('p')!.textContent = copy.extrasHelp
    extras.querySelector('ul')!.replaceChildren(...extraIds.map(id => {
      const item = document.createElement('li'), start = document.createElement('button')
      start.type = 'button'
      start.className = 'secondary'
      start.textContent = guidedTaskText(exercises.get(id)!, language).title + (finishedExercises.has(id) ? ' · ' + copy.doneItem : '')
      start.dataset.exercise = id
      start.addEventListener('click', () => {
        extraOrigin = {lesson:current, index, id}
        showStandalone(id)
      })
      item.append(start)
      return item
    }))
    const title = el('title'), description = el('description'), stage = el('stage')
    title.lang = description.lang = stage.lang = language
    const startSpeed = task.entryKmh ? copy.speed + ' ' + task.entryKmh + ' km/h. ' : ''
    if (mode === 'ready') {
      const text = guidedTaskText(exercises.get(task.id)!, language)
      title.textContent = text.title
      description.textContent = startSpeed + text.brief
      stage.textContent = lessonArea(current, language) + ' · ' + taskLabel
      primary.textContent = passed.has(taskKey(current, index)) ? copy.repeat : copy.start
      el('details').hidden = true
      return
    }

    const step = nextTaskIndex(current, index, passed)
    const last = step === undefined
    const series = activeSeries()
    stage.textContent = lessonLabel + ' · ' + overview.title
    title.textContent = clean && last ? lessonLabel + ' ' + copy.done : taskLabel + (clean ? ' ' + copy.done : ' · ' + copy.practise)
    description.textContent = startSpeed + (clean && last ? overview.summary + (series[series.indexOf(current) + 1] ? '' : ' ' + copy.capstone) : clean ? copy.passed : rewoundDrive ? copy.rewound : finishedWithNotes ? copy.noted : copy.failed)
    primary.textContent = copy.retry
    const next = series[series.indexOf(current) + 1]
    advance.hidden = !clean || (last && !next)
    advance.lang = language
    advance.textContent = last && next ? copy.nextLesson + ' ' + next.number
      : step !== undefined && step !== index + 1 ? copy.resumeTask + ' ' + (step + 1) : copy.nextTask
  }

  return {
    openStandalone,
    /** Records a saved drive, so an extra practice finished cleanly shows as done. */
    noteDrive(report: DriveReport) {
      if (cleanFinish(report)) finishedExercises.add(report.scenarioId)
    },
    acceptSyncedTasks(keys: readonly string[]) {
      keys.forEach(key => passed.add(key))
      updateOptions()
      if (lesson) renderProgress()
      else renderPreparation()
    },
    preferredLanguage: picker.language,
    get language() { return lesson ? picker.language() : 'fi' as const },
    get lessonNumber() { return lesson?.number },
    get taskId() { return lesson?.tasks[index].id },
    get entryKmh() { return lesson?.tasks[index].entryKmh },
    /** Marks the lesson task passed. A drive continued from a rewind point does not count. */
    finish(frame: DriveFrame, rewound = false) {
      rewoundDrive = rewound && passedDrive(frame)
      if (!lesson || rewound || !passedDrive(frame)) return
      const key = taskKey(lesson, index)
      passed.add(key)
      updateOptions()
      return key
    },
    render(next: Mode, frame: DriveFrame, practiceId: string | undefined) {
      if (extraOrigin && extraOrigin.id !== practiceId) extraOrigin = undefined
      mode = next
      if (next === 'drive' || next === 'ready') rewoundDrive = false
      clean = passedDrive(frame) && !rewoundDrive
      finishedWithNotes = !clean && frame.outcome === 'finished'
      renderProgress()
    },
  }
}
