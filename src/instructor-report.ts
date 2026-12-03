import { areas } from './learning/areas'
import { readSnapshot } from './learning/instructor-snapshot'

const el = (id: string) => document.getElementById(id)!
const date = new Intl.DateTimeFormat('fi-FI', { dateStyle: 'long', timeStyle: 'short' })
const decimal = new Intl.NumberFormat('fi-FI', { maximumFractionDigits: 1 })

function render() {
  const data = readSnapshot(location.hash.slice(1))
  el('report').hidden = !data
  if (!data) {
    el('report-status').textContent = 'Lukulinkki on puutteellinen tai sitä ei tunnistettu. Pyydä oppilaalta uusi linkki.'
    return
  }
  el('report-status').textContent = 'Jaettu tilanne ' + date.format(data.created) + '. Tallennettuja ajoja yhteensä ' + data.drives + '.'
  el('report-grades').replaceChildren(...areas.map((area, i) => {
    const row = document.createElement('tr'), label = document.createElement('th')
    label.scope = 'row'
    label.textContent = area
    row.append(label)
    const grades = data.grades[i]
    row.insertCell().textContent = grades.length ? grades.join(' · ') : 'Ei arvioita'
    row.insertCell().textContent = grades.length ? decimal.format(grades.reduce((a, b) => a + b, 0) / grades.length) : '–'
    return row
  }))
  const windowSize = Math.min(data.drives, 5)
  el('report-window').textContent = windowSize < 2 ? 'Toistumisen arviointiin tarvitaan vähintään kaksi ajoa.'
    : 'Ajoja tarkastelussa · ' + windowSize + ' viimeisintä. ' + (data.observations.length
      ? 'Mukana enintään viisi useimmin toistunutta havaintoa.' : 'Sama havainto ei toistunut eri ajoissa.')
  el('report-observations').replaceChildren(...data.observations.map(note => {
    const item = document.createElement('li')
    item.textContent = note.title + ' · ' + note.count + '/' + windowSize + ' ajossa (' + areas[note.area] + ')'
    return item
  }))
}

window.addEventListener('hashchange', render)
render()
