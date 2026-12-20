import { beforeAll, expect, it } from 'vitest'
import { junctionFile, readRoadScenarios } from '../src/content/road-scenarios'
import { junctionWinter, leftViewBlocked } from '../src/content/winter-junction'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { beforeJunction, HZ, neutral, start, step, type State } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'
import { debugNetwork } from '../src/view/debug-network'
import { junctionCue } from '../src/view/exercises'
import { junctionReplay } from '../src/view/junction-replay'

beforeAll(prepareCollisions)

const cue=(s:State,coach=true)=>junctionCue(s,action=>action==='lookLeft'?'L':'R','en',coach)

it('matches the first visible frame in replay and asks only for checks still missing',()=>{
  const record=newRecording(85,'koivula-snowbank-yield')
  record.inputs=Array.from({length:1200},(_,i)=>({...neutral,
    brake:i>=350 && i<840,gas:i>=840,look:i<20 || i===540 ? -1 : i===80 ? 1 : 0,
  }))
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  const {blocked,visible,left,entry}=junctionReplay(frames)!.moments
  expect(blocked).toBe(1)
  expect(cue(frames[blocked!])).toContain('look left again')
  expect(cue(frames[blocked!],false)).not.toContain('look left again')
  expect(cue(frames[visible!-1])).toContain('blocks your view')
  expect(cue(frames[visible!])).toContain('side street on your left (L)')
  expect(cue(frames[visible!])).not.toContain('(R)')
  expect(cue(frames[visible!],false)).toContain('Check both ways and give way')
  expect(left).toBe(541)
  expect(cue(frames[left!-1])).toContain('(L)')
  expect(cue(frames[left!])).toContain('car from the right')
  expect(cue(frames[left!],false)).not.toContain('car from the right')
  expect(cue(frames[entry!-1])).toContain('last car')
  expect(cue(frames[entry!])).toBe('Continue along Koivukatu through the junction.')
})

it.each(['quiet','busy'] as const)('keeps %s arrivals hidden behind the bank and never announces a last car',density=>{
  // With seed 2 both initial cars leave before the next quiet arrival.
  let state=start(2,'winterYield',density)
  const winter=junctionWinter(state.junction)!
  while(leftViewBlocked(state.x,state.z,winter) && state.outcome==='driving') {
    expect(cue(state)).not.toMatch(/Watch traffic|car from|\(L|\(R/)
    state=step(state,{...neutral,look:-1})
  }
  // A held look counts the instant the sight line opens.
  expect(state.sawLeft).toBe(true)
  expect(cue(state)).toContain('side street on your right (R)')
  state=step(state,{...neutral,look:1,brake:true})
  expect(cue(state)).toContain('Watch traffic from the left and right')
  let gap=false,returned=false
  while(state.tick<1500 && state.outcome==='driving') {
    state=step(state,{...neutral,brake:true})
    const message=cue(state)
    expect(message).not.toContain('last car')
    if(message.includes('More cars may arrive')) gap=true
    if(gap && message.includes('Choose a gap')) returned=true
  }
  expect(beforeJunction(state.z)).toBe(true)
  if(density==='quiet') expect(returned).toBe(true)
})

it.each([false,true])('scores the second look only after the left approach is visible (look again %s)', again => {
  let s = start(85,'winterYield')
  const winter = junctionWinter(s.junction)!
  const record = newRecording(85,'koivula-snowbank-yield')
  expect(leftViewBlocked(s.x,s.z,winter)).toBe(true)
  while (s.outcome === 'driving') {
    const t = s.tick
    const look = t < 20 ? -1 : t >= 500 && t < 520 ? 1 : again && t >= 540 && t < 560 ? -1 : 0
    const input = {...neutral,brake:t >= 350 && t < 840,gas:t >= 840 && s.speed*3.6<28,look} as const
    record.inputs.push(input)
    s = step(s,input)
    if (s.tick === 20) expect(s.sawLeft).toBe(false)
    if (s.tick === 540) {
      expect(leftViewBlocked(s.x,s.z,winter)).toBe(false)
      expect(s.speed).toBe(0)
    }
  }
  expect(s.outcome).toBe('finished')
  expect(s.events.map(e => e.rule)).toEqual(again ? [] : ['snowbank'])
  const frames = reconstruct(unpackReplay(packReplay(record)))
  expect(frames.at(-1)).toEqual(s)
  if (!again) expect(frames[s.eventTick!]).toMatchObject({tick:936,sawLeft:false,sawRight:true})
})

it('changes player braking distance and AI cruising and braking on snow', () => {
  const dry = start(85,'stop'), snow = start(85,'winterYield')
  expect(snow.traffic.map(c => c.cruiseSpeed)).toEqual(dry.traffic.map(c => c.cruiseSpeed * 0.75))
  function stopPosition(s: State) {
    while (s.speed > 0) s = step(s,{...neutral,brake:true})
    return s.z
  }
  expect(stopPosition(snow)).toBeLessThan(stopPosition(dry))
  function intervention(s: State) {
    const car = {...s.traffic[1],x:s.x+5.1,speed:4}
    const atConflict = {...s, traffic:[car], z:car.z, speed:0}
    const [next] = step(atConflict,neutral).traffic
    expect(next.yielding).toBe(true)
    return (car.speed-next.speed)*HZ
  }
  expect(intervention(dry)).toBeCloseTo(5)
  expect(intervention(snow)).toBeCloseTo(3)
})

it('records failure to yield even when both sight checks were completed', () => {
  let s = start(85,'winterYield')
  while (s.outcome === 'driving') {
    s = step(s,{...neutral,brake:s.tick < 150,gas:s.tick >= 150,look:s.tick < 20 ? 1 : -1})
  }
  expect(s).toMatchObject({sawLeft:true, sawRight:true, outcome:'collision'})
  expect(s.events.map(e => [e.rule,e.side])).toEqual([['yield','left'],['collision','left']])
})

it('covers road paint and retains the snowbank footprint on the developer map', () => {
  const dry = debugNetwork(start(85,'yield'))
  const snow = debugNetwork(start(85,'winterYield'))
  expect(dry.some(item => item.kind === 'mark')).toBe(true)
  expect(snow.some(item => item.kind === 'mark')).toBe(false)
  expect(snow.some(item => item.kind === 'obstacle')).toBe(true)
  const invalid = structuredClone(junctionFile)
  invalid.scenarios.winterYield.winter.bank.height = 0.5
  expect(() => readRoadScenarios(invalid)).toThrow('winter')
})
