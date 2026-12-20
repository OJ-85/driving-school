import { scanned } from './scan'
import { beforeAll, expect, it } from 'vitest'
import { junctionFile, junctionNetwork, readRoadScenarios } from '../src/content/road-scenarios'
import { carHalfSize, prepareCollisions } from '../src/sim/collisions'
import { neutral, start, step, type State } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'
import { turnerCleared, turningCarPose } from '../src/sim/unsignaled-turn'
import { bodyPoint, HZ } from '../src/sim/vehicle'
import { junctionGuide } from '../src/view/junction-guide'
import { nearbyGap } from '../src/view/nearby-gap'
import { packReplay, unpackReplay } from '../src/learning/history'
import { junctionPractice } from '../src/content/junction-practice-text'
import { junctionCue } from '../src/view/exercises'
import { residentialCueText } from '../src/content/residential-cue-text'

beforeAll(prepareCollisions)

function replayDrive(press:(tick:number)=>boolean) {
  const record=newRecording(85,junctionFile.scenarios.unsignaledTurn.id)
  let state=start(85,'unsignaledTurn')
  while(state.outcome==='driving') {
    const brake=press(state.tick+1)
    const gas=!brake && state.speed*3.6<28 && (state.tick<75 || turnerCleared(state.turner!,state.x))
    const input=scanned(state.tick,{...neutral,gas,brake})
    record.inputs.push(input)
    state=step(state,input,true,true,true,true)
  }
  const saved=unpackReplay(packReplay(record))
  const frames=reconstruct(saved) as State[]
  expect(frames.at(-1)).toEqual(state)
  const guide=junctionGuide(frames,'en',saved.inputs)!
  const at=(key:string)=>guide.timeline.find(m=>m.key===key)?.tick
  return {state,frames,inputs:saved.inputs,guide,at}
}

it('measures a new press from the actual turn, separately from an earlier tap, in each language',()=>{
  const {state,frames,inputs,at}=replayDrive(t=>t===145 || (t>=158 && t<256))
  expect(state).toMatchObject({outcome:'finished',events:[]})
  const turn=state.turner!.turnStartedAt!
  expect(at('turn-start')).toBe(turn)
  expect(at('turn-brake')).toBe(158)
  for(const lang of ['fi','sv','en'] as const) {
    const guide=junctionGuide(frames,lang,inputs)!
    const seconds=((158-turn)/HZ).toLocaleString(lang,{maximumFractionDigits:2})+' s'
    expect(guide.describe(frames[turn]).message).toContain(junctionPractice[lang].turnTip)
    expect(guide.describe(frames[157]).reading).not.toContain(seconds)
    expect(guide.describe(frames[158]).reading).toContain(seconds)
    expect(guide.checks.map(check=>check.tick)).toEqual([1,2])
    expect(guide.timeline.map(m=>m.tick)).toEqual(guide.timeline.map(m=>m.tick).sort((a,b)=>a-b))
  }
  const clear=at('turn-clear')!
  for(const frame of frames.slice(turn)) {
    const corners=[-1,1].flatMap(x=>[-1,1].map(z=>bodyPoint(frame.turner!,x*carHalfSize.x,z*carHalfSize.y)))
    expect(corners.every(p=>p.x>frame.x+carHalfSize.x)).toBe(frame.tick>=clear)
  }
  const gaps=frames.map(f=>nearbyGap(f,f.turner!,'car',false,Infinity)!.distance)
  expect(at('turn-closest')).toBe(gaps.indexOf(Math.min(...gaps)))
  expect(at('turn-impact')).toBeUndefined()
})

it('distinguishes an already held pedal from a press on the exact onset tick',()=>{
  for(const first of [139,147]) {
    const {at,guide,frames}=replayDrive(t=>t>=first && t<256)
    const tick=at('turn-start')!
    expect(tick).toBe(147)
    expect(at('turn-brake')).toBe(first<tick ? undefined : tick)
    expect(guide.describe(frames[tick]).reading).toContain(first<tick ? 'already pressed' : '0 s')
  }
})

it('does not count residual pressure as a response or project beyond an impact',()=>{
  const {state,frames,at,guide}=replayDrive(t=>t>=142 && t<=146)
  expect(frames[147].brake).toBeGreaterThan(0)
  expect(state.outcome).toBe('collision')
  expect(at('turn-brake')).toBeUndefined()
  expect(at('turn-clear')).toBeUndefined()
  expect(at('turn-impact')).toBe(state.tick)
  expect(guide.describe(state).reading).toContain('0 cm')
  expect(guide.describe(state).reading).toContain('not pressed')
  expect(guide.describe(state).message).toContain('collided')
})

it('keeps presses outside the hazard separate and matches live guidance to the last corner clearing',()=>{
  const {frames,at,state,guide}=replayDrive(t=>t<100 || t===270)
  expect(state.outcome).toBe('finished')
  const clear=at('turn-clear')!
  expect(clear).toBeLessThan(270)
  expect(at('turn-brake')).toBeUndefined()
  expect(guide.describe(state).reading).toContain('not pressed')
  for(const lang of ['fi','sv','en'] as const) {
    const keys=(action:string)=>action==='lookLeft' ? 'KeyU' : 'KeyP'
    const copy=residentialCueText[lang]
    expect(junctionCue(frames[0],keys,lang)).toContain('KeyU')
    expect(junctionCue(frames[1],keys,lang)).toContain('KeyP')
    expect(junctionCue(frames[0],keys,lang,false)).toBe(copy.turnApproaching)
    expect(junctionCue({...frames[clear-1],sawLeft:false},keys,lang)).toBe(copy.turnCrossing)
    expect(junctionCue(frames[clear],keys,lang)).toBe(copy.turnClear)
    expect(junctionCue({...frames[clear],sawRight:false},keys,lang)).toContain('KeyP')
  }
})

it('enters from the opposing Koivukatu lane and leaves on the eastbound Lehmustie lane', () => {
  const radius = junctionFile.scenarios.unsignaledTurn.turningCar.radius
  const north = junctionNetwork.incoming.get(junctionNetwork.through.to.id)!
  const east = Array.from(junctionNetwork.outgoing.get(junctionNetwork.player.to.id)!.values()).find(lane => lane.dx === 1)!
  expect(turningCarPose(0,radius)).toEqual({x:north.end.x,z:east.start.z-radius,heading:Math.PI})
  const exit = turningCarPose(radius*Math.PI/2,radius)
  expect(exit.x).toBeCloseTo(north.end.x+radius, 10)
  expect(exit.z).toBe(east.start.z)
  expect(exit.heading).toBe(Math.PI/2)
  const bad = structuredClone(junctionFile)
  bad.scenarios.unsignaledTurn.turningCar.startZ = 10
  expect(() => readRoadScenarios(bad)).toThrow(/turningCar/)
})

it.each([0,85,29001])('replays a safe response and a collision for seed %i', seed => {
  for (const wait of [false,true]) {
    const record = newRecording(seed, junctionFile.scenarios.unsignaledTurn.id)
    let state = start(seed, 'unsignaledTurn')
    while (state.outcome === 'driving') {
      const brake = wait && state.turner!.turnStartedAt !== null && state.turner!.x < state.x + 4
      const input = scanned(state.tick, {...neutral,brake,gas:!brake && state.speed*3.6<28 && (state.tick < 80 || state.turner!.x >= state.x + 4 || !wait)})
      record.inputs.push(input)
      state = step(state,input,true,true,true)
    }
    expect(state.outcome).toBe(wait ? 'finished' : 'collision')
    expect(state.events.map(event => event.rule)).toEqual(wait ? [] : ['turnContact'])
    expect(reconstruct(record).at(-1)).toEqual(state)
  }
  expect(start(seed,'empty').turner).toBeUndefined()
})
