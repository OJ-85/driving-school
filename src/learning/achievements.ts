import { areas } from './areas'
import type { DriveReport } from './history'
import { lessons, resumeIndex } from './lessons'
import { theoryPassKey } from './theory-review'

const basics = lessons.filter(lesson => lesson.number >= 1 && lesson.number <= 4)
const theoryPrefix = theoryPassKey('')

export function learnerAchievements(reports: readonly DriveReport[], passed: ReadonlySet<string>) {
  const topAreas = new Set<string>()
  let cleanDrive = false
  for (const report of reports) {
    if (report.outcome !== 'finished') continue
    const { scores, events } = report.assessment
    if (!events.length && scores.some(score => score.grade !== null)) cleanDrive = true
    for (const score of scores) if (score.grade === 5) topAreas.add(score.area)
  }
  const done = basics.filter(lesson => resumeIndex(lesson, passed) < 0)
  const missingAreas = areas.filter(area => !topAreas.has(area))
  const correct = [...passed].filter(key => key.startsWith(theoryPrefix) && key.length > theoryPrefix.length).length
  return [
    { title: 'Ensimmäinen puhdas harjoitus', criteria: 'Aja arvioitu harjoitus loppuun ilman kirjattuja virheitä tai huomioita.',
      count: Number(cleanDrive), target: 1 },
    { title: 'Käsittelyradan perustaidot', criteria: 'Suorita opetuspolun tuntien 1–4 kaikki tehtävät.',
      count: done.length, target: basics.length,
      remaining: basics.filter(lesson => !done.includes(lesson)).map(lesson => 'Tunti ' + lesson.number + ' · ' + lesson.title) },
    { title: 'Viitonen joka osa-alueelta', criteria: 'Saa arvosana 5 kaikilta neljältä osa-alueelta loppuun ajetuissa harjoituksissa. Arviot voivat olla eri ajoista.',
      count: areas.length - missingAreas.length, target: areas.length, remaining: missingAreas },
    { title: 'Kymmenen teoriavastausta', criteria: 'Vastaa oikein kymmeneen eri teoriakysymykseen.',
      count: Math.min(correct, 10), target: 10 },
  ]
}
