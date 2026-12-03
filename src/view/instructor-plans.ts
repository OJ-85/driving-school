import { planLessons, teachingNotes } from '../content/instructor-plans'
import type { DriveReport } from '../learning/history'
import type { Lesson } from '../learning/lessons'
import { lessonEvidence } from '../learning/lesson-evidence'
import { exerciseChoices } from './exercises'

const el = (id: string) => document.getElementById(id)!
const date = new Intl.DateTimeFormat('fi-FI', { dateStyle: 'short', timeStyle: 'short' })

function action(label: string, click: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'secondary'
  button.textContent = label
  button.addEventListener('click', click)
  return button
}

export function createInstructorPlans(practice: (task: Lesson['tasks'][number]) => void, replay: (id: string, tick: number) => void) {
  let reports: readonly DriveReport[] = []
  const picker = el('plan-lesson') as HTMLSelectElement
  picker.replaceChildren(...planLessons.map(lesson => new Option(lesson.number + '. ' + lesson.title, String(lesson.number))))

  function render() {
    const lesson = planLessons[picker.selectedIndex]
    const notes = teachingNotes[lesson.number]
    el('plan-goal').textContent = lesson.goal
    el('plan-prepare').textContent = notes.prepare
    el('plan-observe').textContent = notes.observe
    el('plan-debrief').textContent = notes.debrief
    el('plan-tasks').replaceChildren(...lesson.tasks.map(task => {
      const choice = exerciseChoices.find(item => item.id === task.id)!
      const item = document.createElement('li')
      item.append(action(choice.title + (task.entryKmh ? ' · ' + task.entryKmh + ' km/h' : ''), () => practice(task)))
      return item
    }))
    el('plan-discussion').hidden = lesson.tasks.length > 0
    const { recent, recurring } = lessonEvidence(lesson, reports)
    el('plan-evidence').textContent = recent.length
      ? 'Ajoja tarkastelussa · ' + recent.length + ' (enintään viisi viimeisintä). Viimeisin ' + date.format(recent[0].endedAt) + '.'
      : 'Tähän tuntiin liittyviä ajoja ei vielä ole tässä selaimessa.'
    el('plan-no-repeat').hidden = recent.length < 2 || recurring.length > 0
    el('plan-observations').replaceChildren(...recurring.map(({ event, reportId, count }) => {
      const item = document.createElement('li'), tip = document.createElement('p')
      tip.textContent = event.tip
      item.append(event.title + ' · ' + count + '/' + recent.length + ' ajossa', tip,
        action('Katso viimeisin havainto uusinnasta · ' + event.title, () => replay(reportId, event.tick)))
      return item
    }))
  }
  picker.addEventListener('change', render)
  return (rows: readonly DriveReport[]) => { reports = rows; render() }
}
