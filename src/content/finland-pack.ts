import type { DriveReport } from '../learning/history'

// The cited Road Traffic Act section connects each exercise to driving on public roads.
export const finlandPack: { title: string, sections: Record<string, number> }[] = [
  { title: 'Keskusta', sections: {
    'koivula-tram-crossing': 11, 'koivula-bus-departure': 26, 'koivula-scooter-turn': 24,
    'koivula-protected-left': 74, 'koivula-lane-change-left': 35, 'koivula-emergency-crossing': 10,
    'koivula-parking-parallel': 36,
  } },
  { title: 'Maantie', sections: {
    'koivula-rural-left': 24, 'koivula-overtaking-meet': 30, 'koivula-overtaking-pass': 32,
    'peltotie-sudden-stop': 20, 'metsatie-night-meeting': 49, 'metsatie-moose': 5, 'metsatie-reindeer': 5,
  } },
  { title: 'Talvi', sections: {
    'koivula-pedestrian-cold-start': 5, 'koivula-snowbank-yield': 5, 'koivula-pedestrian-snowfall': 27,
    'course-braking-ice': 5, 'course-avoidance-snow': 5, 'course-corner-ruts': 5,
  } },
]

export const finlandSections = new Map(finlandPack.flatMap(group => Object.entries(group.sections)))
export const finlandIds = [...finlandSections.keys()]

export function finlandProgress(reports: readonly DriveReport[]) {
  const clean = new Set(reports.filter(report =>
    report.outcome === 'finished' && !report.assessment.events.length
  ).map(report => report.scenarioId))
  const remaining = finlandIds.filter(id => !clean.has(id))
  return { completed: finlandIds.length - remaining.length, next: remaining[0] }
}
