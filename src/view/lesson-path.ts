import { lessons, passedDrive, resumeIndex, taskKey, type Lesson } from '../learning/lessons'
import { readProgress, savePass } from '../learning/progress'
import type { DriveFrame } from '../sim/vehicle'

type Mode = 'ready' | 'drive' | 'paused' | 'result' | 'replay'
const el = (id: string) => document.getElementById(id)!

export function createLessonPath(choices: { id: string, title: string }[], selectExercise: (id?: string) => void) {
  const selector = el('lesson') as HTMLSelectElement
  const guided = el('guided-mode') as HTMLButtonElement
  const solo = el('solo-mode')
  const advance = el('continue-lesson') as HTMLButtonElement
  const titles = new Map(choices.map(({ id, title }) => [id, title]))
  const passed = new Set<string>()
  let lesson: Lesson | undefined
  let index = 0
  let storageFailed = false

  const label = (item: Lesson) => 'Tunti ' + item.number + ' · ' + item.title
  function updateOptions() {
    selector.replaceChildren(...lessons.map(item => new Option(
      label(item) + (resumeIndex(item, passed) < 0 ? ' ✓' : ''), String(item.number),
    )))
    if (lesson) selector.value = String(lesson.number)
  }
  function selectTask(item: Lesson, step: number) {
    lesson = item
    index = step
    selector.value = String(item.number)
    selectExercise(item.tasks[step])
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

  guided.addEventListener('click', () => {
    if (lesson) return
    openLesson(lessons.find(item => resumeIndex(item, passed) >= 0) ?? lessons[0])
    selector.focus()
  })
  function openStandalone(id?: string) {
    lesson = undefined
    selectExercise(id)
    el('exercise').focus()
  }
  solo.addEventListener('click', () => {
    if (lesson) openStandalone()
  })
  selector.addEventListener('change', () => openLesson(lessons[selector.selectedIndex]))
  advance.addEventListener('click', () => {
    if (!lesson) return
    if (index + 1 < lesson.tasks.length) selectTask(lesson, index + 1)
    else {
      const next = lessons[lessons.indexOf(lesson) + 1]
      if (next) openLesson(next)
    }
    el('primary').focus()
  })

  return {
    openStandalone,
    finish(frame: DriveFrame) {
      if (!lesson || !passedDrive(frame)) return
      const key = taskKey(lesson, index)
      passed.add(key)
      updateOptions()
      savePass(key).catch(() => {
        storageFailed = true
        el('storage-notice').hidden = !lesson
      })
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
      if (!lesson) return

      const last = index === lesson.tasks.length - 1
      const taskLabel = 'Tehtävä ' + (index + 1) + '/' + lesson.tasks.length
      if (mode === 'drive') el('stage').textContent = 'Tunti ' + lesson.number + ' · ' + taskLabel
      if (!picking) return

      const current = lesson
      const total = current.tasks.length
      const done = current.tasks.filter((_, i) => passed.has(taskKey(current, i))).length
      el('lesson-progress').textContent = 'Tunnin tehtävät · ' + done + '/' + total + ' suoritettu'
      el('lesson-tasks').replaceChildren(...current.tasks.map((id, i) => {
        const item = document.createElement('li')
        if (i === index) item.setAttribute('aria-current', 'step')
        item.textContent = titles.get(id) + (passed.has(taskKey(current, i)) ? ' · Suoritettu' : '')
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
      const next = lessons[lessons.indexOf(current) + 1]
      advance.hidden = !clean || (last && !next)
      advance.textContent = last && next ? 'Siirry tunnille ' + next.number : 'Seuraava tehtävä'
    },
  }
}
