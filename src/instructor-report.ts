import { sharedReportText } from './content/shared-progress-text'
import { driveHistoryText } from './content/drive-history-text'
import { planLessons } from './content/instructor-plans'
import { instructorNotes } from './content/instructor-plan-translations'
import { lessonOverview, type LessonLanguage } from './content/lesson-translations'
import { areas, areaLabels } from './learning/areas'
import { readSnapshot, type InstructorSnapshot, type RecentDrive, type ReportTitles } from './learning/instructor-snapshot'

const el = (id: string) => document.getElementById(id)!
const picker = el('report-language') as HTMLSelectElement
const refresh = el('refresh-report')
const back = el('report-back')
const practicePlan = el('report-practice-plan') as HTMLButtonElement
const planPicker = el('report-plan') as HTMLSelectElement
const driveButtons = new Map<HTMLButtonElement, RecentDrive>()
let source: HTMLButtonElement | undefined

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
  if (planLanguage !== language) renderPlans(language)
  const fragment = location.hash.slice(1)
  const code = /^live=(view_[A-Za-z0-9_-]{43})$/.exec(fragment)?.[1]
  if (lastView && new URL(lastView).hash !== location.hash) {
    back.hidden = true
    source = undefined
  }
  back.textContent = source === practicePlan ? copy.backToPractice : copy.backToDrives
  refresh.hidden = !code
  refresh.textContent = copy.refresh
  // Native disabled blurs the refresh button during every request.
  refresh.setAttribute('aria-disabled', String(!!code))
  let data: InstructorSnapshot | undefined, message = copy.invalid
  if (code) {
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
    refresh.setAttribute('aria-disabled','false')
  } else data = readSnapshot(fragment)
  const sameReport = lastView && new URL(lastView).hash === location.hash
  lastView = location.href
  const active = document.activeElement
  const hadDriveFocus = active instanceof HTMLButtonElement && driveButtons.has(active)
  const focusedDrive = sameReport && active instanceof HTMLButtonElement ? uniqueDrive(active) : undefined
  const previous = sameReport && source ? uniqueDrive(source) : undefined
  driveButtons.clear()
  if (source !== practicePlan) source = undefined
  renderPractice(code ? undefined : data?.recommendation, language)
  if (active === practicePlan && (!sameReport || practicePlan.hidden)) el('report-status').focus()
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
    back.hidden = true
    if (hadDriveFocus || active === back) el('report-status').focus()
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
  const recent = data.recent ?? []
  renderRecent(recent, language)
  if (!recent.length && source !== practicePlan) back.hidden = true
  if (previous) source = matchDrive(previous)
  if (hadDriveFocus || (active === back && back.hidden)) {
    const fallback = el(recent.length ? 'report-recent-title' : 'report-status')
    const target = focusedDrive ? matchDrive(focusedDrive) : undefined
    const destination = target ?? fallback
    destination.focus()
  }
}

function renderPractice(practice: InstructorSnapshot['recommendation'], language: LessonLanguage) {
  const copy = sharedReportText[language], names = areaLabels[language]
  const description = el('report-practice')
  el('report-recommendation').hidden = !practice
  el('report-recommendation-title').textContent = copy.recommendation
  description.replaceChildren()
  practicePlan.hidden = true
  practicePlan.onclick = null
  practicePlan.textContent = ''
  if (practice) {
    description.append(names[areas[practice.area]] + ' · ', reportTitle(practice, language))
    const lesson = practice.lesson
    if (lesson && planLessons.some(plan => plan.number === lesson)) {
      practicePlan.hidden = false
      practicePlan.textContent = copy.openPlan(lesson)
      practicePlan.onclick = () => openPlan(practicePlan, lesson, language)
    } else if (lesson) description.append(' · ' + copy.lesson(lesson))
  }
  if (practicePlan.hidden && source === practicePlan) {
    source = undefined
    back.hidden = true
  }
}

function openPlan(button: HTMLButtonElement, lesson: number, language: LessonLanguage) {
  const copy = sharedReportText[language]
  source = button
  back.textContent = button === practicePlan ? copy.backToPractice : copy.backToDrives
  back.hidden = false
  planPicker.value = String(lesson)
  renderPlans(language)
  planPicker.focus({preventScroll:true})
  el('report-plans').scrollIntoView({block:'start'})
}

function renderRecent(recent: RecentDrive[], language: LessonLanguage) {
  const copy = sharedReportText[language], history = driveHistoryText[language]
  const outcomes: Record<string, string> = history.outcomes
  const date = new Intl.DateTimeFormat(language, {dateStyle:'long', timeStyle:'medium'})
  el('report-recent-section').hidden = !recent.length
  el('report-recent').replaceChildren(...recent.map((drive, index) => {
    const row = document.createElement('tr'), when = document.createElement('th')
    when.scope = 'row'
    when.id = 'drive-time-' + index
    when.textContent = date.format(drive.ended)
    const name = row.insertCell()
    const title = reportTitle(drive, language)
    title.id = 'drive-title-' + index
    name.append(title)
    const lesson = drive.lesson
    if (lesson && planLessons.some(plan => plan.number === lesson)) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = copy.openPlan(lesson)
      button.setAttribute('aria-describedby', title.id + ' ' + when.id)
      button.setAttribute('aria-controls', 'report-plans')
      driveButtons.set(button,drive)
      button.addEventListener('click', () => openPlan(button, lesson, language))
      name.append(button)
    } else if (lesson) name.append(' · ' + copy.lesson(lesson))
    row.insertBefore(when, name)
    const label = drive.partial ? history.partialDrive : drive.retry ? history.retry : undefined
    const result = label ? label+' · '+history.newEvents(drive.faults) : copy.faults(drive.faults)
    row.insertCell().textContent = (outcomes[drive.outcome] ?? drive.outcome) + ' · ' + result
    return row
  }))
}

// Shared links omit internal drive IDs. A live update can move an entry
// or remove it from the latest five. Never guess between identical rows.
function uniqueDrive(button: HTMLButtonElement) {
  const drive = driveButtons.get(button)
  return drive && matchDrive(drive) === button ? drive : undefined
}

function matchDrive(previous: RecentDrive) {
  const matches = [...driveButtons].filter(([,drive]) =>
    drive.ended === previous.ended && drive.lesson === previous.lesson &&
    drive.title === previous.title && drive.outcome === previous.outcome &&
    drive.faults === previous.faults && drive.retry === previous.retry && drive.partial === previous.partial)
  return matches.length === 1 ? matches[0][0] : undefined
}

back.addEventListener('click', () => {
  const target = source ?? el('report-recent-title')
  target.focus()
  target.scrollIntoView({block:'center'})
  back.hidden = true
  source = undefined
})

// Lesson plans are static content, so they work without a learner link.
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
  if (location.hash.startsWith('#live=') && !document.hidden && refresh.getAttribute('aria-disabled') !== 'true') void render()
}
refresh.addEventListener('click', refreshLive)
document.addEventListener('visibilitychange',refreshLive)
window.addEventListener('pageshow', event => { if (event.persisted) refreshLive() })
window.setInterval(refreshLive,60000)
window.addEventListener('hashchange', render)
window.addEventListener('popstate', render)
render()
