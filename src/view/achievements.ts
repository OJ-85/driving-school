import { learnerAchievements } from '../learning/achievements'
import type { DriveReport } from '../learning/history'

export function showAchievements(reports: readonly DriveReport[], passed: ReadonlySet<string>, partial: boolean) {
  const items = learnerAchievements(reports, passed)
  const earned = items.filter(item => item.count === item.target).length
  document.getElementById('achievement-summary')!.textContent = 'Saavutukset · ' + earned + '/' + items.length
  document.getElementById('achievement-partial')!.hidden = !partial
  document.getElementById('achievement-list')!.replaceChildren(...items.map(item => {
    const row = document.createElement('li'), title = document.createElement('strong')
    const criteria = document.createElement('p'), state = document.createElement('span')
    title.textContent = item.title
    criteria.textContent = item.criteria
    const complete = item.count === item.target
    state.textContent = (complete ? 'Ansaittu' : partial ? 'Tiedossa' : 'Edistyminen') + ' · ' + item.count + '/' + item.target
    row.append(title, criteria, state)
    if (!partial && item.remaining?.length) {
      const remaining = document.createElement('p')
      remaining.textContent = 'Vielä harjoiteltavana · ' + item.remaining.join(', ')
      row.append(remaining)
    }
    return row
  }))
}
