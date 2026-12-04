import { learnerAchievements } from '../learning/achievements'
import { milestoneText } from '../content/learner-milestones'
import { driveHistoryText } from '../content/drive-history-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { DriveReport } from '../learning/history'

export function showAchievements(reports: readonly DriveReport[], passed: ReadonlySet<string>, partial: boolean, language: LessonLanguage) {
  const copy = milestoneText[language]
  const items = learnerAchievements(reports, passed, language)
  const earned = items.filter(item => item.count === item.target).length
  document.getElementById('achievements')!.lang = language
  document.getElementById('achievement-summary')!.textContent = copy.achievements + ' · ' + earned + '/' + items.length
  document.getElementById('achievement-partial')!.textContent = copy.partial
  document.getElementById('achievement-partial')!.hidden = !partial
  document.getElementById('achievement-list')!.replaceChildren(...items.map(item => {
    const row = document.createElement('li'), title = document.createElement('strong')
    const criteria = document.createElement('p'), state = document.createElement('span')
    title.textContent = item.title
    criteria.textContent = item.criteria
    const complete = item.count === item.target
    state.textContent = (complete ? copy.earned : partial ? copy.known : driveHistoryText[language].progress) + ' · ' + item.count + '/' + item.target
    row.append(title, criteria, state)
    if (!partial && item.remaining?.length) {
      const remaining = document.createElement('p')
      remaining.textContent = copy.remaining + ' · ' + item.remaining.join(', ')
      row.append(remaining)
    }
    return row
  }))
}
