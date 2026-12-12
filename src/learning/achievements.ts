import { areas } from './areas'
import { assessmentText } from '../content/assessment-translations'
import { driveHistoryText } from '../content/drive-history-text'
import { lessonOverview, type LessonLanguage } from '../content/lesson-translations'
import { milestoneText } from '../content/learner-milestones'
import type { DriveReport } from './history'
import { lessons, resumeIndex } from './lessons'
import { theoryPassKey } from './theory-review'

const basics = lessons.filter(lesson => lesson.number >= 1 && lesson.number <= 4)
const guided = lessons.filter(lesson => lesson.number >= 1)
const theoryPrefix = theoryPassKey('')

interface Achievement {
  title: string
  criteria: string
  count: number
  target: number
  remaining?: string[]
}

export function learnerAchievements(reports: readonly DriveReport[], passed: ReadonlySet<string>, language: LessonLanguage = 'fi'): Achievement[] {
  const copy = milestoneText[language]
  const topAreas = new Set<string>()
  let cleanDrives = 0
  for (const report of reports) {
    if (report.outcome !== 'finished') continue
    const { scores, events } = report.assessment
    if (!events.length && scores.some(score => score.grade !== null)) cleanDrives++
    for (const score of scores) if (score.grade === 5) topAreas.add(score.area)
  }
  const done = basics.filter(lesson => resumeIndex(lesson, passed) < 0)
  const missingAreas = areas.filter(area => !topAreas.has(area))
  const correct = [...passed].filter(key => key.startsWith(theoryPrefix) && key.length > theoryPrefix.length).length
  return [
    { ...copy.clean,
      count: Math.min(cleanDrives, 1), target: 1 },
    { ...copy.handling,
      count: done.length, target: basics.length,
      remaining: basics.filter(lesson => !done.includes(lesson)).map(lesson =>
        driveHistoryText[language].lesson + ' ' + lesson.number + ' · ' + lessonOverview(lesson, language).title) },
    { ...copy.grades,
      count: areas.length - missingAreas.length, target: areas.length, remaining: missingAreas.map(area => assessmentText[language].areas[area]) },
    { ...copy.theory,
      count: Math.min(correct, 10), target: 10 },
    // Later milestones keep something to aim for after the first lessons.
    { ...copy.cleanTen,
      count: Math.min(cleanDrives, 10), target: 10 },
    { ...copy.path,
      count: guided.filter(lesson => resumeIndex(lesson, passed) < 0).length, target: guided.length },
    { ...copy.theoryFifty,
      count: Math.min(correct, 50), target: 50 },
  ]
}
