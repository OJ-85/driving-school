import { preferenceKeys } from '../controls/storage-keys'
import { lessonPath, lessons, passedDrive, resumeIndex, skipKey, taskKey, type Lesson } from '../learning/lessons'
import { readProgress, savePassedTask } from '../learning/progress'
import { easBriefings } from '../content/eas-briefings'
import { riskLessons } from '../content/risk-lessons'
import type { DriveFrame } from '../sim/vehicle'

export type Mode = 'ready' | 'drive' | 'paused' | 'self-assessment' | 'result' | 'replay'
const el = (id: string) => document.getElementById(id)!

export function createLessonPath(choices: { id: string, title: string }[], selectExercise: (id?: string) => void) {
  const selector = el('lesson') as HTMLSelectElement
  const seriesPicker = el('lesson-series') as HTMLSelectElement
  const preference = preferenceKeys.series
  try { if (localStorage.getItem(preference) === 'risk') seriesPicker.value = 'risk' } catch { /* Session-only selection. */ }
  const activeSeries = () => seriesPicker.value === 'risk' ? riskLessons : lessons
  const guided = el('guided-mode') as HTMLButtonElement
  const solo = el('solo-mode')
  const advance = el('continue-lesson') as HTMLButtonElement
  const skipPanel = el('lesson-skip') as HTMLDetailsElement
  const skip = el('skip-lesson') as HTMLButtonElement
  const titles = new Map(choices.map(({ id, title }) => [id, title]))
  const passed = new Set<string>()
  let lesson: Lesson | undefined
  let index = 0
  let storageFailed = false

  const label = (item: Lesson) => 'Tunti ' + item.number + ' · ' + item.title
  function updateOptions() {
    const path = lessonPath(passed, activeSeries())
    const suffix = {complete:' · Suoritettu', skipped:' · Ohitettu', locked:' · Lukittu', open:''}
    selector.replaceChildren(...path.map(({lesson:item,status}) => {
      const option = new Option(label(item) + suffix[status], String(item.number))
      option.disabled = status === 'locked'
      return option
    }))
    const done = path.filter(entry => entry.status === 'complete').length
    const skipped = path.filter(entry => entry.status === 'skipped').length
    el('lesson-access').textContent = 'Suoritettuja tunteja ' + done + '/' + path.length + ' · Ohitettuja ' + skipped + '.' +
      (path.some(entry => entry.status === 'locked') ? ' Seuraava tunti avautuu, kun suoritat tai ohitat edellisen.' : '')
    if (lesson) selector.value = String(lesson.number)
  }
  function selectTask(item: Lesson, step: number) {
    lesson = item
    index = step
    skipPanel.open = false
    selector.value = String(item.number)
    selectExercise()
  }
  function openLesson(item: Lesson) {
    const resume = resumeIndex(item, passed)
    selectTask(item, Math.max(0, resume))
  }

  updateOptions()
  guided.disabled = true
  readProgress().then(stored => {
    stored.forEach(key => passed.add(key))
    updateOptions()
  }).catch(() => { storageFailed = true }).finally(() => { guided.disabled = false })

  function resumeSeries() {
    const path = lessonPath(passed, activeSeries())
    openLesson((path.find(entry => entry.status === 'open') ?? path.find(entry => entry.status === 'skipped') ?? path[0]).lesson)
    selector.focus()
  }
  guided.addEventListener('click', () => { if (!lesson) resumeSeries() })
  seriesPicker.addEventListener('change', () => {
    try { localStorage.setItem(preference, seriesPicker.value) } catch { /* Session-only selection. */ }
    updateOptions()
    resumeSeries()
  })
  function openStandalone(id?: string) {
    lesson = undefined
    selectExercise(id)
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
      storageFailed = true
      el('storage-notice').textContent = 'Ohitus on käytössä tässä ikkunassa. Selain ei voinut tallentaa sitä.'
      el('storage-notice').hidden = !lesson
    } finally { skip.disabled = false }
    passed.add(key)
    updateOptions()
    if (lesson === current && !el('lesson-outline').hidden) {
      const series = activeSeries()
      openLesson(series[series.indexOf(current) + 1] ?? current)
      selector.focus()
    }
  })
  advance.addEventListener('click', () => {
    if (!lesson) return
    if (index + 1 < lesson.tasks.length) selectTask(lesson, index + 1)
    else {
      const series = activeSeries()
      const next = series[series.indexOf(lesson) + 1]
      if (next) openLesson(next)
    }
    el('primary').focus()
  })

  return {
    openStandalone,
    get lessonNumber() { return lesson?.number },
    get taskId() { return lesson?.tasks[index].id },
    get entryKmh() { return lesson?.tasks[index].entryKmh },
    finish(frame: DriveFrame) {
      if (!lesson || !passedDrive(frame)) return
      const key = taskKey(lesson, index)
      passed.add(key)
      updateOptions()
      return key
    },
    render(mode: Mode, frame: DriveFrame) {
      const picking = mode === 'ready' || mode === 'result'
      solo.setAttribute('aria-pressed', String(!lesson))
      guided.setAttribute('aria-pressed', String(!!lesson))
      el('learning-mode').hidden = !picking
      el('exercise-picker').hidden = !picking || !!lesson
      el('lesson-picker').hidden = !picking || !lesson
      el('lesson-outline').hidden = !picking || !lesson
      el('storage-notice').hidden = !lesson || !storageFailed
      advance.hidden = true
      const briefing = lesson && mode === 'ready' && index === 0 ? easBriefings[lesson.number] : undefined
      el('eas-briefing').hidden = !briefing
      if (briefing) {
        el('eas-topic').textContent = briefing.title
        el('eas-body').textContent = briefing.body
        el('primary').setAttribute('aria-describedby', 'eas-title eas-body')
      } else {
        el('primary').removeAttribute('aria-describedby')
      }
      if (!lesson) return

      const last = index === lesson.tasks.length - 1
      const taskLabel = 'Tehtävä ' + (index + 1) + '/' + lesson.tasks.length
      if (mode === 'drive') el('stage').textContent = 'Tunti ' + lesson.number + ' · ' + taskLabel
      if (!picking) return

      const current = lesson
      skipPanel.hidden = passed.has(skipKey(current)) || resumeIndex(current, passed) < 0
      skip.textContent = 'Ohita tunti ' + current.number
      const total = current.tasks.length
      const done = current.tasks.filter((_, i) => passed.has(taskKey(current, i))).length
      el('lesson-progress').textContent = 'Tunnin tehtävät · ' + done + '/' + total + ' suoritettu'
      el('lesson-tasks').replaceChildren(...current.tasks.map(({id,entryKmh}, i) => {
        const item = document.createElement('li')
        if (i === index) item.setAttribute('aria-current', 'step')
        item.textContent = titles.get(id) + (entryKmh ? ' · ' + entryKmh + ' km/h' : '') + (passed.has(taskKey(current, i)) ? ' · Suoritettu' : '')
        return item
      }))
      el('stage').textContent = mode === 'ready' ? current.area + ' · ' + taskLabel : label(current)
      if (mode === 'ready') {
        el('details').hidden = true
        el('description').textContent = current.goal + ' ' + el('description').textContent
        el('primary').textContent = passed.has(taskKey(current, index)) ? 'Kertaa tehtävä' : 'Aloita tehtävä'
        return
      }
      const clean = passedDrive(frame)
      el('title').textContent = clean && last ? 'Tunti ' + current.number + ' suoritettu' : taskLabel + (clean ? ' suoritettu' : ' · Harjoittele uudelleen')
      el('description').textContent = clean && last ? current.summary : clean ? 'Voit jatkaa seuraavaan tehtävään tai katsoa oman ajosi uusinnan.'
        : 'Katso ajopalaute ja kokeile samaa tehtävää uudelleen.'
      const series = activeSeries()
      const next = series[series.indexOf(current) + 1]
      advance.hidden = !clean || (last && !next)
      advance.textContent = last && next ? 'Siirry tunnille ' + next.number : 'Seuraava tehtävä'
    },
  }
}
