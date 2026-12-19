import {expect,it} from 'vitest'
import {packageServer} from './package-server'
import {playtestOptions,playtestRound} from './playtest'
import {playtestSheet} from './playtest-sheet'

const files={'index.html':Buffer.from('game'),'assets/road.wasm':Buffer.from('physics')}

it('accepts a pinned digest and reserves room for all ten activities',()=>{
  const checksum='ab'.repeat(32)
  expect(playtestOptions([])).toEqual({firstPort:41900})
  expect(playtestOptions(['--port=65526','--sha256='+checksum])).toEqual({firstPort:65526,checksum})
  for(const args of [['--port=65527'],['--port=0'],['--port=80'],['--port=1234.5'],['--port=41400','--port=41600'],
    ['--sha256=../output'],['--sha256='],['--host=0.0.0.0']]) expect(()=>playtestOptions(args)).toThrow('Usage')
})

it('isolates each exercise and prints the digest and eight lesson fields for each learner',async()=>{
  const round=await playtestRound(files,0)
  try {
    expect(round.links.map(row=>row.id).join('')).toBe('ABCDE')
    const origins=new Set<string>()
    const checksum='ab'.repeat(32)
    const sheet=playtestSheet(round.links,checksum,'resume')
    expect(sheet.match(/<section>/g)).toHaveLength(6)
    expect(sheet.split(checksum)).toHaveLength(7)
    expect(sheet.match(/<td><\/td>/g)).toHaveLength(5*8+5*2)
    expect(sheet).not.toMatch(/<script|<form|<input/)
    for(const {junction,path} of round.links) {
      expect(new URL(junction).search).toBe('?seed=fixed')
      expect(new URL(path).search).toBe('')
      for(const address of [junction,path]) {
        const url=new URL(address)
        expect(url.hostname).toBe('127.0.0.1')
        origins.add(url.origin)
        expect(sheet.split('href="'+address+'"')).toHaveLength(3)
        expect(await (await fetch(address)).text()).toBe('game')
      }
    }
    expect(origins.size).toBe(10)
  } finally { await round.stop() }
})

it('serves only archive files, reports missing assets and accepts no responses',async()=>{
  const missing=new Set<string>()
  const local=packageServer(files,missing)
  try {
    const base=await local.listen()
    const asset=await fetch(base+'assets/road.wasm',{method:'HEAD'})
    expect(asset.headers.get('content-type')).toBe('application/wasm')
    expect(await asset.text()).toBe('')
    expect((await fetch(base,{method:'POST'})).status).toBe(405)
    expect((await fetch(base+'%FF')).status).toBe(400)
    expect((await fetch(base+'../PELITESTI.md')).status).toBe(404)
    expect((await fetch(base+'notes.html?text=example')).status).toBe(404)
    expect([...missing]).toEqual(['/PELITESTI.md','/driving-school/notes.html'])
  } finally { await local.stop() }
})

it('rejects a busy port instead of silently shifting learner profiles',async()=>{
  const local=packageServer(files)
  try {
    const url=new URL(await local.listen())
    await expect(playtestRound(files,Number(url.port))).rejects.toMatchObject({code:'EADDRINUSE'})
    expect(await (await fetch(url)).text()).toBe('game')
  } finally { await local.stop() }
})
