import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { lessons, taskKey, skipKey } from '../src/learning/lessons.ts'
import { createLessonSyncServer } from '../scripts/lesson-sync.mjs'
import { theoryIds } from '../src/learning/theory-sync.ts'
import { areas } from '../src/learning/areas.ts'
import { examPageSize } from '../src/learning/exam-sync.ts'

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
  assert.equal((await merge(code,[skipKey(lessons[2])],['riskiklippi/unknown'])).status,400)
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
  for (const bad of [{...due,id:'unknown'},{...due,step:3},{...due,updated:-1},{...due,dueDay:0.5}]) {
    assert.equal((await theory(code,[bad],[skipKey(lessons[2])])).status,400)
  }
  assert.equal((await theory(code,[due,due])).status,400)
  const all = [...theoryIds].map(id => ({...due,id}))
  assert.equal((await (await theory(other,all)).json()).theory.length,all.length)
  const history = (account,body) => send('exam-history','POST',account,body)
  const pending = {id:'exam-000',endedAt:1,ticks:60,reason:null,scores:areas.map(area => ({area,grade:4}))}
  const rated = {...pending,answers:[null,2,3,5]}
  const batch = Array.from({length:examPageSize},(_,i) => ({...pending,id:'exam-'+String(i+1).padStart(3,'0')}))
  assert.equal((await history(code,{attempts:[pending,...batch]})).status,400)
  for (const bad of [{...rated,answers:[0,1,1,1]},{...rated,scores:[]},{...rated,route:{seed:-1,description:'x'}},{...rated,inputs:[]}]) {
    assert.equal((await history(code,{attempts:[pending,bad]})).status,400)
  }
  assert.deepEqual(await (await history(code,{after:null})).json(),{attempts:[],next:null})
  assert.equal((await history(code,{attempts:batch})).status,200)
  assert.equal((await history(code,{attempts:[pending]})).status,200)
  assert.equal((await history(code,{attempts:[rated]})).status,200)
  const retries = await Promise.all([history(code,{attempts:[pending]}),history(code,{attempts:[{...rated,answers:[5,5,5,5],ticks:999}]})])
  assert.ok(retries.every(response => response.status === 200))
  await stop()
  await start()
  const page = await (await history(code,{after:null})).json()
  assert.equal(page.attempts.length,examPageSize)
  assert.equal(page.next,page.attempts.at(-1).id)
  const last = await (await history(code,{after:page.next})).json()
  assert.equal(last.next,null)
  assert.deepEqual([...page.attempts,...last.attempts],[rated,...batch])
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
  assert.equal((await merge(other,[second])).status,200)
})
