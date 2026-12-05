import { sharedReportText } from './content/shared-progress-text'
import { areas, areaLabels } from './learning/areas'
import { readSnapshot, type InstructorSnapshot } from './learning/instructor-snapshot'

const el = (id: string) => document.getElementById(id)!
const picker = el('report-language') as HTMLSelectElement

let revision = 0, lastView = ''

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
  document.querySelectorAll('thead th').forEach((th,i) => { th.textContent = copy.columns[i] })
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
  if (!data) {
    el('report-status').textContent = message
    el('report-grades').replaceChildren()
    el('report-observations').replaceChildren()
    return
  }
  const date = new Intl.DateTimeFormat(language, {dateStyle:'long', timeStyle:'short'})
  const decimal = new Intl.NumberFormat(language, {maximumFractionDigits:1})
  el('report-status').textContent = copy.status(date.format(data.created), data.drives)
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
    const item = document.createElement('li'), title = document.createElement('span')
    const translated = language !== 'fi' && note.titles?.[language]
    title.lang = translated ? language : 'fi'
    title.textContent = translated || note.title
    item.append(title, ' · ' + copy.frequency(note.count, windowSize) + ' (' + names[areas[note.area]] + ')')
    return item
  }))
}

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
