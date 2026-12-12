import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { practiceStatistic } from '../src/learning/practice-statistics.ts'
import { createLessonSyncServer } from '../scripts/lesson-sync.mjs'
import { practiceStatisticsReport } from '../scripts/practice-statistics.mjs'

test('practice statistics count only the first new mistake and use coarse time intervals', () => {
  const scenarioId = 'course-steering'
  const area = 'Ajoneuvon käsittely'
  const report = {scenarioId, outcome:'finished', ticks:23000, assessment:{events:[
    {tick:1810, area, severity:'vakava virhe'}, {tick:50, area, severity:'huomio'}, {tick:600, area, severity:'virhe'},
  ]}}
  assert.deepEqual(practiceStatistic(report), {scenario:scenarioId, result:'mistake', area, seconds:10})
  assert.equal(practiceStatistic(report, 600).seconds, 30)
  assert.deepEqual(practiceStatistic(report, 1810), {scenario:scenarioId, result:'finished', area:null, seconds:null})
  assert.deepEqual(practiceStatistic({...report, outcome:'timeout'}, 1810), {scenario:scenarioId, result:'timeout', area:null, seconds:300})
})

test('practice counts are opt-in at the server, validate the fixed vocabulary and persist only totals', async t => {
  const dir = await mkdtemp(join(tmpdir(),'ajovuoro-statistics-'))
  const filename = join(dir,'test.sqlite')
  let server, endpoint
  async function start(practiceStats) {
    server = createLessonSyncServer(filename, {practiceStats})
    server.listen(0, '127.0.0.1')
    await once(server,'listening')
    endpoint = 'http://127.0.0.1:' + server.address().port + '/api/practice-statistics'
  }
  async function stop() {
    const done = once(server,'close')
    server.close()
    await done
  }
  t.after(async () => {
    if (server?.listening) await stop()
    await rm(dir, {recursive:true, force:true})
  })
  const post = (sample, headers = {}) => fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json', ...headers}, body:JSON.stringify(sample)})
  const sample = {scenario:'course-inspection', result:'mistake', area:'Oman toiminnan hallinta', seconds:10}
  await start(false)
  assert.equal((await post(sample)).status,404)
  await stop()
  await start(true)
  for (const headers of [{Cookie:'fixture=1'}, {Authorization:'Bearer fixture'}, {Referer:'https://example.test/lesson'}]) {
    assert.equal((await post(sample, headers)).status,400)
  }
  for (const bad of [null, {...sample, learner:'test'}, {...sample, scenario:'custom'}, {...sample, area:'name'},
    {...sample, seconds:11}, {...sample, seconds:310}, {...sample, result:'finished'}, {...sample, area:null}]) {
    assert.equal((await post(bad)).status,400)
  }
  assert.equal((await fetch(endpoint)).status,404)
  assert.equal((await post({...sample, details:'x'.repeat(600)})).status,413)
  const responses = await Promise.all(Array.from({length:5}, () => post(sample)))
  assert.ok(responses.every(r => r.status === 204 && !r.headers.has('Set-Cookie')))
  await stop()
  await start(true)
  assert.equal((await post({...sample,result:'finished',area:null,seconds:null})).status,204)
  await stop()
  const db = new DatabaseSync(filename, {readOnly:true})
  try {
    assert.deepEqual(db.prepare('PRAGMA table_info(practice_counts)').all().map(row => row.name), ['scenario','result','area','seconds','attempts'])
    assert.equal(db.prepare('SELECT count(*) AS n FROM practice_counts').get().n,2)
    assert.equal(db.prepare('SELECT count(*) AS n FROM accounts').get().n,0)
    assert.deepEqual(practiceStatisticsReport(db), [{scenario:sample.scenario, attempts:6, withProblems:5,
      locations:[{result:'mistake', area:sample.area, fromSecond:10, attempts:5}]}])
  } finally { db.close() }
})
