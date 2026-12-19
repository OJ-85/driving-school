import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

function cli(...args) {
  const run = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/simulate.mjs', ...args], {encoding:'utf8'})
  if (run.error) throw run.error
  return { status:run.status, stderr:run.stderr, report:run.stdout.trim() ? JSON.parse(run.stdout) : undefined }
}

it('runs the reference agent end to end and independently reproduces its exact report', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ajovuoro-sim-'))
  try {
    const file = join(dir, 'koeajo.json')
    const drive = cli('run', 'koivula-exam-route', '--agent', 'scripts/exam-driver.ts', '--expect', 'clean', '--save', file)
    expect(drive.status, drive.stderr).toBe(0)
    expect(drive.report).toMatchObject({ outcome:'finished', state:{gear:'P', stopsMade:[2410,6460]}, assessment:{events:[]} })
    expect(drive.report.tick).toBeGreaterThan(14*60*60)
    const saved = JSON.parse(readFileSync(file, 'utf8'))
    expect(saved.runs.reduce((ticks, run) => ticks + run.ticks, 0)).toBe(drive.report.tick)
    const replay = cli('replay', file, '--expect', 'clean')
    expect(replay.status, replay.stderr).toBe(0)
    expect(replay.report).toEqual(drive.report)
  } finally { rmSync(dir, {recursive:true, force:true}) }
}, 30000)

it('distinguishes expectation failures from invalid commands and supports partial seeded runs', () => {
  const missedScan = cli('run', 'koivula-empty', '--control', 'gas', '--expect', 'clean')
  expect(missedScan.status).toBe(1)
  expect(missedScan.report).toMatchObject({ outcome:'finished', state:{events:[{rule:'speed',limit:30},{rule:'scan'}]} })
  const partial = cli('run', 'koivula-right', '--seed', '345', '--ticks', '10', '--expect', 'driving')
  expect(partial.status, partial.stderr).toBe(0)
  expect(partial.report).toMatchObject({ tick:10, seed:345 })
  expect(cli('run', 'koivula-right', '--ticks', '-1').status).toBe(2)
}, 30000)
