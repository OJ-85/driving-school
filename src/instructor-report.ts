import { sharedReportText } from './content/shared-progress-text'
import { driveHistoryText } from './content/drive-history-text'
import { planLessons } from './content/instructor-plans'
import { instructorNotes } from './content/instructor-plan-translations'
import { lessonOverview, type LessonLanguage } from './content/lesson-translations'
import { areas, areaLabels } from './learning/areas'
import { readSnapshot, type InstructorSnapshot, type ReportTitles } from './learning/instructor-snapshot'

const el = (id: string) => document.getElementById(id)!
const picker = el('report-language') as HTMLSelectElement

let revision = 0, lastView = ''

function reportTitle(row: {title:string, titles?:ReportTitles}, language: LessonLanguage) {
  const span = document.createElement('span')
  const translated = language !== 'fi' && row.titles?.[language]
  span.lang = translated ? language : 'fi'
  span.textContent = translated || row.title
  return span
}

async function render() {
  const request = ++revision
  const requested = new URL(location.href).searchParams.get('lang')
  const language = requested === 'sv' || requested === 'en' ? requested : 'fi'
  const copy = sharedReportText[language], names = areaLabels[language]
  picker.value = document.documentElement.lang = language
  el('report-language-control').hidden = false
  document.title = copy.heading + ' · Ajovuoro'
  el('report-view').textContent = 'Ajovuoro · ' + copy.view
  el('report-title').textContent = copy.heading
  picker.labels![0].textContent = copy.language
  el('report-grades-title').textContent = copy.grades
  el('report-grades-help').textContent = copy.history
  el('report-observations-title').textContent = copy.observations
  el('report-grades').closest('table')!.querySelectorAll('thead th').forEach((th,i) => { th.textContent = copy.columns[i] })
  el('report-recent').closest('table')!.querySelectorAll('thead th').forEach((th,i) => { th.textContent = copy.recentColumns[i] })
  el('report-recent-title').textContent = copy.recent
  el('report-help').textContent = copy.howTo
  renderPlans(language)
  const fragment = location.hash.slice(1)
  const code = /^live=(view_[A-Za-z0-9_-]{43})$/.exec(fragment)?.[1]
  const refresh = el('refresh-report') as HTMLButtonElement
  refresh.hidden = !code
  refresh.textContent = copy.refresh
  let data: InstructorSnapshot | undefined, message = copy.invalid
  if (code) {
    refresh.disabled = true
    if (lastView !== location.href || el('report').hidden) {
      el('report').hidden = true
      el('report-status').textContent = copy.loading
    }
    try {
      const response = await fetch('/api/lesson-sync/instructor-report',{
        headers:{Authorization:'Bearer '+code}, credentials:'omit', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(15000),
      })
      if (response.status === 404) message = copy.revoked
      else if (!response.ok) message = copy.offline
      else {
        const {snapshot} = await response.json()
        if (snapshot === null) message = copy.empty
        else if (typeof snapshot === 'string') data = readSnapshot(snapshot)
      }
    } catch { message = copy.offline }
    if (request !== revision) return
    refresh.disabled = false
  } else data = readSnapshot(fragment)
  lastView = location.href
  el('report').hidden = !data
  el('report-help').hidden = !!data
  if (!data) {
    // A bare page is not an error: it explains how to get a link instead.
    el('report-status').textContent = fragment ? message : ''
    el('report-grades').replaceChildren()
    el('report-window').replaceChildren()
    el('report-lessons').replaceChildren()
    el('report-exam').replaceChildren()
    el('report-observations').replaceChildren()
    el('report-recent').replaceChildren()
    return
  }
  const date = new Intl.DateTimeFormat(language, {dateStyle:'long', timeStyle:'short'})
  const decimal = new Intl.NumberFormat(language, {maximumFractionDigits:1})
  // A dated link is frozen at sharing time; a live link refreshes from the sync server.
  el('report-status').textContent = copy.status(date.format(data.created), data.drives) + (code ? '' : ' ' + copy.frozen)
  el('report-grades').replaceChildren(...areas.map((area, i) => {
    const row = document.createElement('tr'), label = document.createElement('th')
    label.scope = 'row'
    label.textContent = names[area]
    row.append(label)
    const grades = data.grades[i]
    row.insertCell().textContent = grades.length ? grades.join(' · ') : copy.none
    row.insertCell().textContent = grades.length ? decimal.format(grades.reduce((a, b) => a + b, 0) / grades.length) : '–'
    return row
  }))
  const windowSize = Math.min(data.drives, 5)
  el('report-window').textContent = windowSize < 2 ? copy.oneDrive : copy.window(windowSize) + ' ' + (data.observations.length ? copy.included : copy.noRepeat)
  el('report-observations').replaceChildren(...data.observations.map(note => {
    const item = document.createElement('li')
    item.append(reportTitle(note, language), ' · ' + copy.frequency(note.count, windowSize) + ' (' + names[areas[note.area]] + ')')
    return item
  }))
  // Older links carry neither, so the section only appears when the link has them.
  el('report-path-section').hidden = !data.lessons && !data.exam
  el('report-path-title').textContent = copy.path
  el('report-lessons').hidden = !data.lessons
  el('report-lessons').textContent = data.lessons ? copy.lessons(data.lessons.done, data.lessons.total) : ''
  el('report-exam').textContent = data.exam ? copy.exam(data.exam.passed, data.exam.kind === 'full', date.format(data.exam.ended), data.exam.attempts) : copy.noExam
  const recent = data.recent ?? [], outcomes: Record<string, string> = driveHistoryText[language].outcomes
  el('report-recent-section').hidden = !recent.length
  el('report-recent').replaceChildren(...recent.map(drive => {
    const row = document.createElement('tr'), when = document.createElement('th')
    when.scope = 'row'
    when.textContent = date.format(drive.ended)
    const name = row.insertCell()
    name.append(reportTitle(drive, language), drive.lesson ? ' · ' + copy.lesson(drive.lesson) : '')
    row.insertBefore(when, name)
    const history=driveHistoryText[language]
    const result=drive.retry ? history.retry+' · '+history.newEvents(drive.faults) : copy.faults(drive.faults)
    row.insertCell().textContent = (outcomes[drive.outcome] ?? drive.outcome) + ' · ' + result
    return row
  }))
}

// Lesson plans are static content, so they work without a learner link.
const planPicker = el('report-plan') as HTMLSelectElement
let planLanguage: LessonLanguage | undefined
function renderPlans(language: LessonLanguage) {
  const copy = sharedReportText[language]
  if (planLanguage !== language) {
    const selected = planPicker.selectedIndex
    planLanguage = language
    el('report-plans-title').textContent = copy.plans
    planPicker.labels![0].textContent = copy.choosePlan
    planPicker.replaceChildren(...planLessons.map(lesson => new Option(lesson.number + '. ' + lessonOverview(lesson, language).title, String(lesson.number))))
    planPicker.selectedIndex = Math.max(0, selected)
    el('report-plans').querySelectorAll('dt').forEach((term, i) => { term.textContent = copy.planHeadings[i] })
  }
  const lesson = planLessons[planPicker.selectedIndex], notes = instructorNotes[language][lesson.number]
  const overview = lessonOverview(lesson, language)
  el('report-plan-title').textContent = lesson.number + '. ' + overview.title
  el('report-plan-goal').textContent = overview.goal
  el('report-plan-prepare').textContent = notes.prepare
  el('report-plan-observe').textContent = notes.observe
  el('report-plan-debrief').textContent = notes.debrief
}
planPicker.addEventListener('change', () => { if (planLanguage) renderPlans(planLanguage) })

picker.addEventListener('change', () => {
  const url = new URL(location.href)
  if (picker.value === 'fi') url.searchParams.delete('lang')
  else url.searchParams.set('lang', picker.value)
  history.replaceState(null, '', url.href)
  render()
})
function refreshLive() {
  if (location.hash.startsWith('#live=') && !document.hidden) void render()
}
el('refresh-report').addEventListener('click', render)
document.addEventListener('visibilitychange',refreshLive)
window.addEventListener('pageshow', event => { if (event.persisted) refreshLive() })
window.setInterval(refreshLive,60000)
window.addEventListener('hashchange', render)
window.addEventListener('popstate', render)
render()
