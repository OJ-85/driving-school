import { scanned } from './scan'
import { beforeAll, expect, it } from 'vitest'
import data from '../src/content/priority-road.json'
import { priorityRoad, readPriorityRoad } from '../src/content/priority-road'
import { prepareCollisions } from '../src/sim/collisions'
import { start, step, neutral, junctions } from '../src/sim/intersection'
import { advanceSession, authoredRecording, newRecording, reconstruct, startRecording, retryBeforeEvent } from '../src/sim/replay'
import { eventsFor } from '../src/learning/assessment'
import { debugNetwork } from '../src/view/debug-network'
import { junctionDraft } from '../src/content/authored-scenario'
import { packReplay, unpackReplay } from '../src/learning/history'
import { junctionCue } from '../src/view/exercises'

beforeAll(prepareCollisions)

function drive(seed: number, decision: 'yield'|'continue'|'wait-upstream', checks:'both'|'neither'|'first-only'|'second-only'|'miss-right'='both') {
  let s = start(seed,'priority')
  const record = newRecording(seed,junctions.priority.id)
  const frames = [s]
  while (s.outcome === 'driving') {
    const wait = decision === 'yield' && s.z < -32 && s.traffic[1].x > -4 || decision === 'wait-upstream' && s.tick < 500
    const input = scanned(s.tick, {...neutral,brake:wait,gas:!wait && Math.round(s.speed*3.6)<29})
    if (checks==='neither' || checks==='second-only') input.look=0
    if (checks!=='neither' && checks!=='first-only') {
      if (s.z < -24 && s.z > -28) input.look=-1
      if (s.z <= -28 && s.z > -31 && checks!=='miss-right') input.look=1
    }
    record.inputs.push(input)
    s = step(s,input,true,true,true)
    frames.push(s)
  }
  return {s,frames,record}
}

it('keeps the missed checks separate even when both crossings have the same fault',()=>{
  const {s,frames,record}=drive(85,'yield','neither')
  expect(s.events.map(e=>e.scan?.street)).toEqual(['Lehmustie','Pajukatu'])
  for (const [i,event] of s.events.entries()) {
    const edge=priorityRoad.approaches[i].entryZ
    expect(frames[event.tick-1].z-2.2).toBeGreaterThanOrEqual(edge)
    expect(frames[event.tick].z-2.2).toBeLessThan(edge)
    expect(eventsFor(s)[i].title).toContain(event.scan!.street)
  }
  expect(reconstruct(unpackReplay(packReplay(record)))).toEqual(frames)
  const second=drive(85,'yield','second-only').s
  expect(second.events).toEqual([s.events[0]])
  expect(eventsFor(second)[0].tip).toContain('kumpaakaan')
  expect(drive(85,'yield','first-only').s.events).toEqual([s.events[1]])
})

it('prompts for the outstanding side only, then accepts a corrected retry before Pajukatu',()=>{
  const {s,frames,record}=drive(85,'yield','miss-right')
  const [event]=s.events
  expect(s.events).toEqual([{tick:event.tick,rule:'scan',scan:{street:'Pajukatu',sawLeft:true,sawRight:false}}])
  const firstClear=frames.findIndex(f=>f.z+2.2 < -4.1)
  expect(frames[firstClear-1]).toMatchObject({sawLeft:true,sawRight:true})
  expect(frames[firstClear]).toMatchObject({sawLeft:false,sawRight:false})
  for (const language of ['fi','sv','en'] as const) {
    const keys=(action:string)=>action==='lookRight'?'KeyP':'KeyU'
    const cue=(tick:number,coach=true)=>junctionCue(frames[tick],keys,language,coach)
    expect(cue(firstClear)).toContain('KeyU')
    expect(cue(firstClear)).toContain('KeyP')
    expect(cue(event.tick-1)).toContain('B2')
    expect(cue(event.tick-1)).toContain('KeyP')
    expect(cue(event.tick-1)).not.toContain('KeyU')
    expect(cue(event.tick-1,false)).not.toContain('KeyP')
    expect(cue(event.tick)).not.toContain('KeyP')
    const [report]=eventsFor(s,language)
    expect(report.title).toContain('Pajukatu')
    expect(report.tip).toContain({fi:'Oikea',sv:'höger',en:'right'}[language])
  }
  const retry=retryBeforeEvent(record,event.tick)
  let state=retry.state
  for(const [index,input] of record.inputs.slice(state.tick).entries()) {
    state=advanceSession(state,index===0 ? {...input,look:1} : input,record.version)
  }
  expect(state).toMatchObject({outcome:'finished',events:[]})
})

it('preserves one scan in old stock and editor recordings and restricts new versions to this route',()=>{
  const {record}=drive(85,'yield','first-only')
  const editor=authoredRecording({...junctionDraft('priority'),seed:85,carKmh:18.72})
  expect([record.version,editor.version]).toEqual([81,82])
  expect(newRecording(85,record.scenarioId,'busy').version).toBe(81)
  for (const source of [record,editor]) {
    const play=(version:typeof record.version)=>reconstruct(unpackReplay(packReplay({...source,inputs:record.inputs,version}))).at(-1)!
    const current=play(source.version), legacy=play(source.authored?71:70)
    expect(current).toMatchObject({outcome:'finished',events:[{rule:'scan',scan:{street:'Pajukatu'}}]})
    expect(legacy).toMatchObject({outcome:'finished',events:[],z:current.z,speed:current.speed})
  }
  expect(()=>startRecording({...record,scenarioId:junctions.right.id})).toThrow()
  expect(()=>startRecording({...authoredRecording(junctionDraft('right')),version:82})).toThrow()
})

it.each([5,85,5033])('allows a safe crossing of both junctions under seed %i', seed => {
  const {s,frames} = drive(seed,'yield')
  expect(s).toMatchObject({outcome:'finished',events:[]})
  const waiting = frames.find(f => f.traffic[0].yieldingAtSign && f.traffic[0].speed === 0)!
  expect(waiting.traffic[0].x - 2.2).toBeCloseTo(priorityRoad.approaches[0].sideLine,2)
  expect(waiting.traffic[1].yieldingAtSign).toBeUndefined()
  expect(s.traffic[0].x).toBeLessThan(0)
  expect(s.z).toBeLessThanOrEqual(priorityRoad.finishZ)
})

it('records forcing the right-hand car to brake after B2, even below 30 km/h', () => {
  const {s,frames,record} = drive(85,'continue')
  expect(Math.max(...frames.map(f => f.speed*3.6))).toBeLessThan(30)
  expect(s.events).toEqual([{tick:expect.any(Number),rule:'priorityEnd',side:'right',actor:1}])
  expect(eventsFor(s)[0].section).toContain('24 §')
  const at = s.events[0].tick
  expect(frames[at].z).toBeLessThan(priorityRoad.approaches[1].signZ)
  expect(frames[at-1].traffic[1].yielding).toBe(false)
  expect(frames[at].traffic[1].yielding).toBe(true)
  expect(reconstruct(JSON.parse(JSON.stringify(record)))).toEqual(frames)
})

it('lets the side-road driver proceed if the learner waits upstream, and permits a rolling crossing after B2', () => {
  const {s,frames} = drive(85,'wait-upstream')
  expect(frames[499].traffic[0].x).toBeLessThan(0)
  expect(s).toMatchObject({outcome:'finished',events:[]})
  expect(frames.filter(f => f.z < 0).every(f => f.speed > 0)).toBe(true)
})

it('places B5 on both side approaches of the priority junction and leaves the second crossing unsigned', () => {
  const signs = debugNetwork(start(85,'priority')).filter(shape => shape.kind === 'junction-sign')
  expect(signs.map(shape => shape.code)).toEqual(['B1','B5','B5','B2'])
  const triangles = priorityRoad.signs.filter(sign => sign.code === 'B5')
  expect(triangles.map(sign => Math.sign(sign.x)*sign.yaw)).toEqual([Math.PI/2,Math.PI/2])
  expect(debugNetwork(start()).some(shape => shape.kind === 'junction-sign')).toBe(false)
  const invalid = structuredClone(data)
  invalid.approaches[1].signZ = -60
  expect(() => readPriorityRoad(invalid)).toThrow('priority-road.approaches')
})
