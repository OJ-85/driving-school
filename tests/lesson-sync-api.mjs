import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { lessons, taskKey, skipKey } from '../src/learning/lessons.ts'
import { createLessonSyncServer } from '../scripts/lesson-sync.mjs'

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
  await stop()
  await start()
  const keys = [first,second].sort()
  assert.deepEqual(await (await merge(code,[])).json(),{keys})
  assert.deepEqual(await (await merge(code,[],[])).json(),{keys,clips:[clip,another].sort()})
  assert.deepEqual(await (await merge(other,[],[])).json(),{keys:[],clips:[]})
  assert.equal((await send('account','DELETE',code)).status,204)
  assert.equal((await merge(code,[first])).status,401)
  assert.equal((await merge(other,[second])).status,200)
})
