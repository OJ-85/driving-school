import { DatabaseSync } from 'node:sqlite'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { areas } from '../src/learning/areas.ts'
import { roadScenarios } from '../src/content/road-scenarios.ts'

const scenarios = new Set(Object.values(roadScenarios).flatMap(index => [...index.keys()]))
const outcomes = new Set(['finished','mistake','collision','danger','off-route','timeout'])

export function createPracticeCounter(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS practice_counts (
    scenario TEXT NOT NULL, result TEXT NOT NULL, area TEXT NOT NULL, seconds INTEGER NOT NULL,
    attempts INTEGER NOT NULL, PRIMARY KEY(scenario,result,area,seconds)
  ) WITHOUT ROWID`)
  const increment = db.prepare(`INSERT INTO practice_counts VALUES (?,?,?,?,1)
    ON CONFLICT(scenario,result,area,seconds) DO UPDATE SET attempts=attempts+1`)
  return sample => {
    if (!sample || typeof sample !== 'object' || Object.keys(sample).length !== 4) return false
    const {scenario, result, area, seconds} = sample
    if (!scenarios.has(scenario) || !outcomes.has(result) || (area !== null && !areas.includes(area))) return false
    if (result === 'finished') {
      if (area !== null || seconds !== null) return false
    } else {
      if (!Number.isInteger(seconds) || seconds < 0 || seconds > 300 || seconds % 10 !== 0) return false
      if (result === 'mistake' && area === null) return false
    }
    increment.run(scenario, result, area ?? '', seconds ?? -1)
    return true
  }
}

export function practiceStatisticsReport(db) {
  const report = new Map()
  const rows = db.prepare('SELECT * FROM practice_counts ORDER BY attempts DESC, scenario, result, area, seconds')
  for (const row of rows.iterate()) {
    let entry = report.get(row.scenario)
    if (!entry) {
      entry = {scenario:row.scenario, attempts:0, withProblems:0, locations:[]}
      report.set(row.scenario, entry)
    }
    entry.attempts += row.attempts
    if (row.result !== 'finished') {
      entry.withProblems += row.attempts
      entry.locations.push({result:row.result, area:row.area || null, fromSecond:row.seconds, attempts:row.attempts})
    }
  }
  return [...report.values()].sort((a,b) => b.withProblems-a.withProblems || a.scenario.localeCompare(b.scenario))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const filename = process.argv[2] || process.env.AJOVUORO_SYNC_DB
  if (!filename) throw Error('Anna palvelimen SQLite-tietokannan polku.')
  const db = new DatabaseSync(filename, {readOnly:true})
  try { console.log(JSON.stringify(practiceStatisticsReport(db), null, 2)) }
  finally { db.close() }
}
