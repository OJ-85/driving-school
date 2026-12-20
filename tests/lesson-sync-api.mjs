import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { lessons, taskKey, skipKey } from '../src/learning/lessons.ts'
import { createLessonSyncServer } from '../scripts/lesson-sync.mjs'
import { theoryIds } from '../src/learning/theory-sync.ts'
import { areas } from '../src/learning/areas.ts'
import { examPageSize } from '../src/learning/exam-sync.ts'
import { drivePageSize } from '../src/learning/drive-sync.ts'
import { driveScenario } from '../src/sim/headless.ts'
import { driveReport } from '../src/learning/history.ts'
import { readSnapshot } from '../src/learning/instructor-snapshot.ts'

test('two devices merge lesson progress, including concurrent and retried requests, across a restart', async t => {
  const dir = await mkdtemp(join(tmpdir(),'ajovuoro-sync-'))
  let server, base
  async function start() {
    server = createLessonSyncServer(join(dir,'accounts.sqlite'))
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    base = 'http://127.0.0.1:'+server.address().port+'/api/lesson-sync/'
  }
  async function stop() {
    const stopped = once(server,'close')
    server.close()
    await stopped
  }
  t.after(async () => {
    if (server?.listening) await stop()
    await rm(dir,{recursive:true,force:true})
  })
  await start()
  const send = (resource,method,code,input) => fetch(base+resource, {method,
    headers: {'Content-Type':'application/json', ...(code ? {Authorization:'Bearer '+code} : {})},
    body: input === undefined ? undefined : JSON.stringify(input)})
  async function create() {
    const response = await send('accounts','POST',null,{})
    assert.equal(response.status,201)
    assert.equal(response.headers.get('Cache-Control'),'no-store')
    const {code} = await response.json()
    assert.match(code,/^[A-Za-z0-9_-]{32}$/)
    return code
  }
  const code = await create(), other = await create()
  assert.notEqual(code,other)
  const merge = (account,keys,clips) => send('merge','POST',account,{keys,clips})
  const first = taskKey(lessons[0],0), second = skipKey(lessons[1])
  const clip = 'riskiklippi/koulukatu-1', another = 'riskiklippi/koivukatu-1'
  const responses = await Promise.all([merge(code,[first],[clip]),merge(code,[second]),merge(code,[first],[clip]),merge(code,[],[another])])
  assert.ok(responses.every(response => response.status === 200))
  assert.equal((await merge(null,[])).status,401)
  assert.equal((await merge(code,['x'.repeat(20000)])).status,413)
  assert.equal((await fetch(base+'accounts',{method:'POST',body:'{}'})).status,415)
  assert.equal((await merge(code,[skipKey(lessons[2]),'teoria/example'])).status,400)
  // Well-formed marks from other content versions are ignored instead of failing the sync.
  const mixed = await merge(await create(),[skipKey(lessons[2]),'99/tuleva-tehtava'],['riskiklippi/unknown'])
  assert.equal(mixed.status,200)
  assert.equal(mixed.headers.get('x-ajovuoro-sync'),'1')
  const merged = await mixed.json()
  assert.ok(merged.keys.includes(skipKey(lessons[2])) && !merged.keys.includes('99/tuleva-tehtava') && !merged.clips.includes('riskiklippi/unknown'))
  assert.equal((await merge(code,[],[first])).status,400)
  assert.equal((await merge(code,[clip])).status,400)
  const theory = (account,cards,keys=[]) => send('merge-theory','POST',account,{keys,clips:[],theory:cards})
  const due = {id:'turvavali',passed:false,updated:1,step:2,dueDay:20000}
  const graduated = {...due,passed:true,updated:2,step:null,dueDay:0}
  const lapse = {...due,passed:false,updated:3,step:0,dueDay:20010}
  const older = {...due,updated:0,dueDay:19000}
  const recent = {...older,step:0,dueDay:19100}
  await theory(code,[recent])
  assert.deepEqual((await (await theory(code,[older])).json()).theory,[recent])
  assert.equal((await theory(code,[due])).status,200)
  const concurrent = await Promise.all([theory(code,[graduated]),theory(code,[due])])
  assert.ok(concurrent.every(response => response.status === 200))
  assert.deepEqual((await (await theory(code,[due])).json()).theory,[graduated])
  assert.deepEqual((await (await theory(code,[lapse])).json()).theory,[{...lapse,passed:true}])
  // A card for a removed or renamed question is dropped, not a reason to reject the sync.
  assert.deepEqual((await (await theory(code,[{...due,id:'removed-question'}])).json()).theory,[{...lapse,passed:true}])
  // A card stored before its question was removed is not sent back to clients that would reject it.
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(join(dir,'accounts.sqlite'))
  const owner = db.prepare("SELECT account FROM theory_progress WHERE question='turvavali'").get().account
  db.prepare('INSERT INTO theory_progress VALUES (?,?,?)').run(owner,'removed-question',JSON.stringify({...due,id:'removed-question'}))
  db.close()
  assert.deepEqual((await (await theory(code,[])).json()).theory,[{...lapse,passed:true}])
  for (const bad of [{...due,id:7},{...due,step:3},{...due,updated:-1},{...due,dueDay:0.5}]) {
    assert.equal((await theory(code,[bad],[skipKey(lessons[2])])).status,400)
  }
  assert.equal((await theory(code,[due,due])).status,400)
  const all = [...theoryIds].map(id => ({...due,id}))
  assert.equal((await (await theory(other,all)).json()).theory.length,all.length)
  const history = (account,body) => send('exam-history','POST',account,body)
  const pending = {id:'exam-000',endedAt:1,ticks:60,reason:null,scores:areas.map(area => ({area,grade:4}))}
  const rated = {...pending,answers:[null,2,3,5]}
  const batch = Array.from({length:examPageSize},(_,i) => ({...pending,id:'exam-'+String(i+1).padStart(3,'0')}))
  const newest = batch.at(-1)
  newest.endedAt = 2
  newest.reason = 'Keskeytys'
  assert.equal((await history(code,{attempts:[pending,...batch]})).status,400)
  for (const bad of [{...rated,answers:[0,1,1,1]},{...rated,scores:[]},{...rated,route:{seed:-1,description:'x'}},{...rated,inputs:[]},
    {...rated,reason:' '},{...rated,endedAt:9e15},{...rated,scores:areas.map(area=>({area,grade:2}))}]) {
    assert.equal((await history(code,{attempts:[pending,bad]})).status,400)
  }
  assert.deepEqual(await (await history(code,{after:null})).json(),{attempts:[],next:null})
  assert.equal((await history(code,{attempts:batch})).status,200)
  assert.equal((await history(code,{attempts:[pending]})).status,200)
  assert.equal((await history(code,{attempts:[rated]})).status,200)
  const retries = await Promise.all([history(code,{attempts:[pending]}),history(code,{attempts:[{...rated,answers:[5,5,5,5],ticks:999}]})])
  assert.ok(retries.every(response => response.status === 200))
  const evidenceHistory = body => send('exam-history-evidence','POST',code,body)
  const detail = {area:areas[0],kind:'improvement',scenarioId:'koivula-exam-route',fi:'Pysähdy ruutuun.',en:'Stop in the bay.'}
  for (const evidence of [[{...detail,fi:42}],[detail,detail],[{...detail,en:'x'.repeat(513)}]]) {
    assert.equal((await evidenceHistory({attempts:[{...rated,evidence}]})).status,400)
  }
  assert.equal((await evidenceHistory({attempts:[{...pending,evidence:[detail]}]})).status,200)
  assert.equal((await evidenceHistory({attempts:[{...rated,evidence:[{...detail,fi:'Myöhempi teksti.'}]}]})).status,200)
  const practice = {...rated,evidence:[detail],practiceId:'course-steering'}
  assert.equal((await evidenceHistory({attempts:[practice]})).status,400)
  assert.equal((await evidenceHistory({attempts:[{...practice,practiceId:'invalid exercise'}],withPractice:true})).status,400)
  assert.equal((await evidenceHistory({attempts:[practice],withPractice:true})).status,200)
  assert.equal((await evidenceHistory({attempts:[rated],withPractice:true})).status,200)
  const drives = (account,body) => send('drive-history','POST',account,body)
  async function share(owner) {
    const response = await send('instructor-link','POST',owner,{})
    assert.equal(response.status,200)
    const result = await response.json()
    assert.match(result.code,/^view_[A-Za-z0-9_-]{43}$/)
    return result.code
  }
  const read = reader => send('instructor-report','GET',reader)
  const reader = await share(code), otherReader = await share(other)
  assert.equal(await share(code),reader)
  assert.notEqual(otherReader,reader)
  const empty = await read(reader)
  assert.equal(empty.headers.get('Cache-Control'),'no-store')
  assert.deepEqual(await empty.json(),{snapshot:null})
  assert.equal((await read(code)).status,404)
  assert.equal((await read(null)).status,404)
  assert.equal((await drives(reader,{after:null})).status,401)
  assert.equal((await merge(reader,[])).status,401)
  assert.equal((await send('instructor-link','DELETE',reader)).status,401)
  assert.equal((await send('account','DELETE',reader)).status,401)
  const simulation = await driveScenario('course-inspection',1,5,() => ({cabin:'finish'}),true)
  const id = '0'.repeat(32)
  const archive = JSON.parse(JSON.stringify({report:{...driveReport(simulation.report.state,'course-inspection','Lähtötarkastus',1),id},replay:simulation.replay}))
  const examReplay = (owner,body) => send('exam-replay','POST',owner,body)
  const stage = {
    summary:{scenarioId:archive.replay.scenarioId,assessment:archive.report.assessment},
    replay:{...archive.replay,runs:[{...archive.replay.runs[0],ticks:30}]},
  }
  stage.summary.en = stage.summary.sv = stage.summary.assessment.events.map(({title,tip}) => ({title,tip}))
  const part = {id:pending.id,index:0,total:2,stage}
  const replayPage = async () => (await evidenceHistory({after:null,withReplays:true})).json()
  assert.equal((await examReplay(reader,part)).status,401)
  assert.equal((await examReplay(other,part)).status,404)
  assert.equal((await examReplay(code,{...part,index:1})).status,409)
  assert.equal((await examReplay(code,{...part,total:1})).status,400)
  const damaged = {...stage,replay:{...stage.replay,version:-123}}
  assert.equal((await examReplay(code,{...part,stage:damaged})).status,400)
  assert.deepEqual((await replayPage()).replays,{})
  const uploaded = await Promise.all([examReplay(code,part),examReplay(code,part)])
  assert.ok(uploaded.every(response => response.status === 200))
  assert.deepEqual((await replayPage()).replays,{[pending.id]:{saved:1,total:2}})
  assert.equal((await examReplay(code,{id:pending.id,index:0})).status,404)
  assert.equal((await examReplay(code,{...part,index:1})).status,200)
  assert.equal((await drives(code,archive)).status,200)
  let firstSummary = readSnapshot((await (await read(reader)).json()).snapshot)
  assert.equal(firstSummary.drives,1)
  assert.deepEqual(Object.keys(firstSummary).sort(),['created','drives','exam','grades','lessons','observations','recent','version'])
  assert.equal(firstSummary.lessons.total,lessons.length)
  assert.deepEqual(firstSummary.exam,{ended:2,kind:'short',attempts:batch.length+1,passed:null})
  assert.equal(firstSummary.recent.length,1)
  assert.equal(firstSummary.recent[0].titles.en,'Driving position and pre-drive checks')
  // An existing live reader must receive the new projection even without another upload.
  await stop()
  const legacyDb = new DatabaseSync(join(dir,'accounts.sqlite'))
  try {
    const {lessons: _lessons, ...older} = firstSummary
    const old = {...older, exam:{...firstSummary.exam,passed:false}, recent:firstSummary.recent.map(({titles, ...drive}) => drive)}
    legacyDb.prepare('UPDATE instructor_links SET snapshot=? WHERE snapshot IS NOT NULL AND snapshot != ?')
      .run(Buffer.from(JSON.stringify(old)).toString('base64url'),'')
    legacyDb.exec('PRAGMA user_version=2')
  } finally { legacyDb.close() }
  await start()
  firstSummary = readSnapshot((await (await read(reader)).json()).snapshot)
  assert.equal(firstSummary.recent[0].titles.sv,'Körställning och kontroll före start')
  assert.equal(firstSummary.lessons.total,lessons.length)
  assert.equal(firstSummary.exam.passed,null,'An older cached link disclosed an unfinished result')
  // Submitting the reflection updates the existing link without another drive or lesson.
  newest.answers = [null,null,null,null]
  assert.equal((await history(code,{attempts:[newest]})).status,200)
  const submitted = readSnapshot((await (await read(reader)).json()).snapshot)
  assert.deepEqual(submitted.exam,{ended:2,kind:'short',attempts:batch.length+1,passed:false})
  assert.equal((await drives(code,{...archive,report:{...archive.report,title:'Retried upload'}})).status,200)
  const invalid = 'f'.repeat(32)
  for (const replay of [{...archive.replay,scenarioId:'other'}, {...archive.replay,version:99},
    {...archive.replay,runs:[{ticks:1e9,input:{}}]}, {...archive.replay,runs:[{ticks:1,input:{gas:'bad',brake:false,look:0}}]}]) {
    assert.equal((await drives(code,{report:{...archive.report,id:invalid},replay})).status,400)
  }
  assert.equal((await drives(code,{report:{...archive.report,id:invalid,assessment:{scores:[]}},replay:archive.replay})).status,400)
  assert.equal((await drives(code,{id:invalid})).status,404)
  for (let i=1;i<=drivePageSize;i++) {
    assert.equal((await drives(code,{...archive,report:{...archive.report,id:i.toString(16).padStart(32,'0')}})).status,200)
  }
  await stop()
  await start()
  assert.equal(await share(code),reader)
  const latest = readSnapshot((await (await read(reader)).json()).snapshot)
  assert.equal(latest.drives,drivePageSize+1)
  assert.equal(latest.observations[0].count,5)
  assert.equal(latest.observations[0].titles.en,'Pre-drive inspection incomplete')
  assert.deepEqual(await (await read(otherReader)).json(),{snapshot:null})
  assert.equal((await send('instructor-link','DELETE',code)).status,204)
  assert.equal((await read(reader)).status,404)
  const replacement = await share(code)
  assert.notEqual(replacement,reader)
  assert.equal((await read(reader)).status,404)
  assert.deepEqual(await (await drives(code,{id})).json(),archive)
  const driveList = await (await drives(code,{after:null})).json()
  assert.equal(driveList.ids.length,drivePageSize)
  assert.equal(driveList.next,driveList.ids.at(-1))
  assert.deepEqual(await (await drives(code,{after:driveList.next})).json(),{ids:[drivePageSize.toString(16).padStart(32,'0')],next:null})
  assert.equal((await drives(other,{id})).status,404)
  assert.deepEqual(await (await drives(other,{after:null})).json(),{ids:[],next:null})
  const braking = await driveScenario('course-braking-ice',42,600,state => ({brake:state.tick>=12}),true,undefined,50)
  const measured = JSON.parse(JSON.stringify({
    report:{...driveReport(braking.report.state,braking.report.scenarioId,'Jarrutus jäällä'),dailyDay:20000},replay:braking.replay}))
  assert.equal(measured.report.braking.entryKmh,50)
  assert.ok(measured.report.braking.afterBrake > 0)
  assert.equal((await drives(other,measured)).status,200)
  assert.deepEqual(await (await drives(other,{id:measured.report.id})).json(),measured)
  const rain = await driveScenario('koivula-rain-yield',85,600,() => ({gas:true}),true,'busy')
  const wetDrive = JSON.parse(JSON.stringify({
    report:driveReport(rain.report.state,rain.report.scenarioId,'Kärkikolmio vesisateessa'),replay:rain.replay}))
  assert.equal(wetDrive.report.junctionTraffic,'busy')
  assert.equal((await drives(other,{...wetDrive,report:{...wetDrive.report,junctionTraffic:'quiet'}})).status,400)
  assert.equal((await drives(other,{id:wetDrive.report.id})).status,404)
  assert.equal((await drives(other,wetDrive)).status,200)
  assert.deepEqual(await (await drives(other,{id:wetDrive.report.id})).json(),wetDrive)
  const page = await (await history(code,{after:null})).json()
  assert.equal(page.attempts.length,examPageSize)
  assert.equal(page.next,page.attempts.at(-1).id)
  const last = await (await history(code,{after:page.next})).json()
  assert.equal(last.next,null)
  assert.deepEqual([...page.attempts,...last.attempts],[rated,...batch])
  const richPage = await (await evidenceHistory({after:null})).json()
  assert.deepEqual(richPage.attempts[0],{...rated,evidence:[detail]})
  assert.deepEqual((await replayPage()).replays,{[pending.id]:{saved:2,total:2}})
  assert.deepEqual(await (await examReplay(code,{id:pending.id,index:1})).json(),stage)
  assert.equal(Object.hasOwn(richPage,'replays'),false)
  const practicePage = await (await evidenceHistory({after:null,withPractice:true})).json()
  assert.deepEqual(practicePage.attempts[0],practice)
  assert.deepEqual(await (await history(other,{after:null})).json(),{attempts:[],next:null})
  assert.deepEqual((await (await theory(code,[])).json()).theory,[{...lapse,passed:true}])
  const keys = [first,second].sort()
  assert.deepEqual(await (await merge(code,[])).json(),{keys})
  assert.deepEqual(await (await merge(code,[],[])).json(),{keys,clips:[clip,another].sort()})
  assert.deepEqual(await (await merge(other,[],[])).json(),{keys:[],clips:[]})
  assert.equal((await send('account','DELETE',code)).status,204)
  assert.equal((await merge(code,[first])).status,401)
  assert.equal((await theory(code,[])).status,401)
  assert.equal((await history(code,{after:null})).status,401)
  assert.equal((await drives(code,{id})).status,401)
  assert.equal((await examReplay(code,{id:pending.id,index:0})).status,401)
  assert.equal((await read(replacement)).status,404)
  assert.equal((await read(otherReader)).status,200)
  assert.equal((await merge(other,[second])).status,200)
})

test('limits account creation and request rate for a public server', async t => {
  const dir = await mkdtemp(join(tmpdir(),'ajovuoro-sync-limits-'))
  const server = createLessonSyncServer(join(dir,'accounts.sqlite'),{limits:{accountsPerHour:2,requestsPerMinute:6}})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async () => {
    const stopped = once(server,'close')
    server.close()
    await stopped
    await rm(dir,{recursive:true,force:true})
  })
  const base = 'http://127.0.0.1:'+server.address().port+'/api/lesson-sync/'
  const create = () => fetch(base+'accounts',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
  assert.deepEqual([(await create()).status,(await create()).status,(await create()).status],[201,201,429])
  const merge = () => fetch(base+'merge',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"keys":[]}'})
  const statuses = []
  for (let i = 0; i < 4; i++) statuses.push((await merge()).status)
  assert.deepEqual(statuses,[401,401,401,429])
})
