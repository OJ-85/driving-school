import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { ruralEntry, ruralEntrySteering, startRuralEntry, stepRuralEntry } from '../src/sim/rural-entry'
import { newRecording, reconstruct } from '../src/sim/replay'
import { HZ,neutral } from '../src/sim/vehicle'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { driveReport, packReplay, unpackReplay } from '../src/learning/history'
import { keyboardSteer } from '../src/controls/steering'
import { ruralEntryCue } from '../src/view/exercises'
import { ruralEntryMoments, ruralEntryReplay } from '../src/view/rural-entry-replay'
import { savedTranslatedTask } from '../src/view/saved-lesson'
import { readRuralEntryRoad } from '../src/content/rural-entry-road'

beforeAll(prepareCollisions)
function drive(side:'left'|'right',wait:number,prepare=true,limitSpeed=true,seed=85) {
  const variant = ruralEntry.scenarios[side], recording = newRecording(seed,variant.id)
  let s = startRuralEntry(seed,variant), peak = 0
  const braking = new Set<number>()
  while (s.outcome === 'driving') {
    const t = s.tick, look = prepare && t===wait+8 ? -1 : prepare && t===wait+18 ? 1 : 0
    const cap = s.establishedTick === null ? 4.4 : limitSpeed ? 21.8 : 27
    const input = {...neutral,gas:t>=wait && s.speed<cap,steer:ruralEntrySteering(s),look,
      signal:t===0 && prepare ? s.turn : undefined} as const
    recording.inputs.push(input)
    s = stepRuralEntry(s,input)
    for (const actor of s.traffic) if (actor.braking) braking.add(actor.direction)
    peak = Math.max(peak,s.speed)
  }
  return {s,peak,braking,recording}
}
it.each(['right','left'] as const)('joins the %s exit after the gap opens and accelerates at road speed', side => {
  const {s,peak,recording} = drive(side,510)
  expect(s).toMatchObject({outcome:'finished',events:[],signal:'off'})
  expect(Math.sign(s.x)).toBe(side==='right'?1:-1)
  expect(Math.sign(s.z)).toBe(Math.sign(s.x))
  expect(peak*3.6).toBeGreaterThan(76)
  const frames=reconstruct(unpackReplay(packReplay(recording)))
  expect(frames.at(-1)).toEqual(s)
  const entered=frames.findIndex(f=>f.world==='rural-entry' && f.entered)
  const en=ruralEntryReplay(ruralEntryMoments(frames,'en'),[{tick:entered,label:'Looking left'}])
  expect(en.labels.get(entered)).toBe('Looking left · Entered Harjuntie')
  expect(en.labels.get(s.establishedTick!)).toContain('Turn completed')
  expect(entered).toBeLessThan(s.establishedTick!)
  for (const d of [1,-1]) {
    const cleared=frames.findIndex(f=>f.world==='rural-entry' && f.traffic.some(a=>
      a.direction===d && a.x*d-2.2>ruralEntry.map.sideHalfWidth))
    expect(cleared).toBeGreaterThan(0)
    expect(cleared).toBeLessThan(entered)
    expect(en.labels.get(cleared)).toBe('Car from the '+(d===1?'left':'right')+' cleared the junction')
    expect(en.overhead.has(cleared)).toBe(true)
  }
  expect([...en.labels.values()].join(' ')).not.toContain('braking')
  const report=driveReport(s,s.scenarioId,ruralEntry.scenarios[side].title)
  expect(savedTranslatedTask(report)?.id).toBe(s.scenarioId)
  for (const language of ['sv','en'] as const) {
    const replay=ruralEntryReplay(ruralEntryMoments(frames,language),[])
    expect([...replay.labels.keys()]).toEqual([...en.labels.keys()])
    const saved=translateSavedAssessment(report.assessment,s,language)
    expect(saved).toEqual(assess(s,language))
    expect(saved.scores.map(row=>row.grade)).toEqual(report.assessment.scores.map(row=>row.grade))
    const strengths=saved.scores.flatMap(row=>row.strength?[row.strength]:[])
    expect(strengths).toHaveLength(3)
    expect(strengths.every(text=>!Object.values(ruralEntry.scenarios[side].goals).includes(text))).toBe(true)
  }
  expect(report.assessment).toEqual(assess(s))
})
it.each(['right','left'] as const)('can follow the displayed %s turn cues at keyboard steering speed',side=>{
  let s=startRuralEntry(85,ruralEntry.scenarios[side]),steer=0
  while (s.outcome==='driving') {
    const t=s.tick, cue=ruralEntryCue(s,undefined,'en')
    steer=keyboardSteer(steer,cue.startsWith('Steer left')?-1:cue.startsWith('Steer right')?1:0,s.speed)
    s=stepRuralEntry(s,{...neutral,steer,gas:t>=510 && Math.round(s.speed*3.6)<(cue.includes('m remaining')?79:16),
      look:t===518?-1:t===528?1:0,signal:t===0?side:undefined})
  }
  expect(s).toMatchObject({outcome:'finished',events:[]})
})
it('reacts to a driver who cuts in front of near-lane traffic and replays its braking', () => {
  const {s,braking,recording} = drive('right',0)
  expect([...braking]).toEqual([1])
  const event = s.events.find(e=>e.rule==='yield')!
  const frames=reconstruct(recording)
  expect(frames[event.tick]).toMatchObject({traffic:expect.arrayContaining([expect.objectContaining({direction:1,braking:true})])})
  const {labels,overhead}=ruralEntryReplay(ruralEntryMoments(frames,'en'),[])
  expect(labels.get(event.tick)).toContain('Car from the left started braking')
  expect(overhead.has(event.tick)).toBe(true)
  expect([...labels.values()].filter(label=>label.includes('braking'))).toHaveLength(1)
  expect(assess(s).suggestion).toBe(s.scenarioId)
})
it('distinguishes a left turn across a clear near lane from a safe gap in the far lane', () => {
  const {s,braking,recording} = drive('left',90)
  expect([...braking]).toEqual([-1])
  const replay=ruralEntryReplay(ruralEntryMoments(reconstruct(recording),'sv'),[])
  expect(replay.labels.get(s.events.find(e=>e.rule==='yield')!.tick)).toContain('Bilen från höger började bromsa')
  expect([...replay.labels.values()].join(' ')).not.toContain('Svängen avslutades')
  expect(s).toMatchObject({outcome:'collision',events:expect.arrayContaining([expect.objectContaining({rule:'contact'})])})
  expect(drive('right',120).s.events).toEqual([])
})
it('grades the signal, both observations and sustained speeding separately', () => {
  const {s} = drive('right',510,false,false)
  expect(s.events.map(e=>e.rule)).toEqual(['look','signal','speed'])
  const base = startRuralEntry(10,ruralEntry.scenarios.right)
  const crossing = {...base,tick:7*HZ,z:ruralEntry.map.mainHalfWidth+2.2,speed:1,signal:'right' as const,leftTick:5,rightTick:7*HZ}
  expect(stepRuralEntry(crossing,neutral).events.map(e=>e.rule)).toEqual(['look'])
  const entered = stepRuralEntry({...crossing,leftTick:7*HZ},neutral)
  expect(stepRuralEntry(entered,{...neutral,signal:'off'}).events.map(e=>e.rule)).toEqual(['signal'])
})
it('rejects leaving the carriageway, choosing the opposing lane or taking the wrong exit', () => {
  const base = startRuralEntry(85,ruralEntry.scenarios.right)
  for (const [x,z] of [[12,-2],[-15,2],[0,-6]]) {
    const s = stepRuralEntry({...base,x,z,heading:Math.PI/2,entered:true,traffic:[]},neutral)
    expect(s).toMatchObject({outcome:'off-route',events:expect.arrayContaining([expect.objectContaining({rule:'route'})])})
  }
})
it('seeds the arrival times and validates traffic placement and both directions', () => {
  const variant = ruralEntry.scenarios.right
  expect(startRuralEntry(1,variant).traffic).not.toEqual(startRuralEntry(2,variant).traffic)
  const bad = structuredClone(ruralEntry)
  bad.scenarios.right.traffic[0].direction = -1
  expect(() => readRuralEntryRoad(bad)).toThrow('.traffic')
})
