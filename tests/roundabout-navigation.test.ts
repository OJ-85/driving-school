import { beforeAll, expect, it } from 'vitest'
import { readRoundaboutNetwork } from '../src/content/roundabout-network'
import voice from '../src/content/roundabout-voice.json'
import { assess, eventsFor } from '../src/learning/assessment'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { newRecording, reconstruct } from '../src/sim/replay'
import { startRoundabout, stepRoundabout } from '../src/sim/roundabout'
import { roundaboutNavigation } from '../src/sim/roundabout-navigation'
import { roundabout, roundaboutMapLine, roundaboutRoute, roundaboutSteering } from '../src/sim/roundabout-road'
import { neutral, type Input } from '../src/sim/vehicle'
import { debugNetwork } from '../src/view/debug-network'

beforeAll(prepareCollisions)

const routes = [
  {variant:roundabout.scenarios.first, exit:1, signalPhase:'approach', arrival:'roundabout-first'},
  {variant:roundabout.scenarios.standard, exit:2, signalPhase:'past-first', arrival:'roundabout-second'},
  {variant:roundabout.scenarios.third, exit:3, signalPhase:'past-second', arrival:'roundabout-third'},
] as const

it.each(routes)('navigates, assesses and replays exit $exit', ({variant,exit,signalPhase,arrival}) => {
  const record = newRecording(85,variant.id)
  let state = startRoundabout(record.seed,variant)
  const {target,segments,exitNumber} = roundaboutRoute(variant.id)
  expect(exitNumber).toBe(exit)
  expect(target.id).toBe(variant.destination)
  for (let i=1; i<segments.length; i++) expect(segments[i].from).toBe(segments[i-1].to)
  const line = roundaboutMapLine(variant.id)
  expect(line.at(-1)).toEqual(target.toWorld(-target.pathX,roundabout.triggers.finishDistance))
  expect(debugNetwork(state)).toContainEqual(expect.objectContaining({kind:'route',points:line}))
  const spoken = new Set<string>()
  let signalled = false
  while (state.outcome === 'driving') {
    const guidance = roundaboutNavigation(state)
    if (guidance.voice) {
      expect(guidance.instruction).toContain(voice[guidance.voice])
      spoken.add(guidance.voice)
    }
    const input: Input = {...neutral,gas:state.tick>=230 && state.speed*3.6<27,brake:state.tick<230,steer:roundaboutSteering(state)}
    if (!signalled && state.phase === signalPhase) {
      input.signal = 'right'
      signalled = true
    }
    record.inputs.push(input)
    state = stepRoundabout(state,input)
  }
  expect([...spoken]).toEqual(exit === 1 ? [arrival] : [arrival,'roundabout-leave'])
  expect(state).toMatchObject({outcome:'finished',events:[]})
  for(const [language,ordinal] of [['sv',['första','andra','tredje'][exit-1]],['en',['first','second','third'][exit-1]]] as const) {
    const scores=assess(state,language).scores
    expect(scores.find(row=>row.area==='Oman toiminnan hallinta')?.strength).toContain(ordinal)
    expect(roundaboutNavigation(startRoundabout(record.seed,variant),undefined,language).instruction).toContain(ordinal)
  }
  expect(reconstruct(unpackReplay(packReplay(record))).at(-1)).toEqual(state)
  const noSignal = {...record,inputs:record.inputs.map(input => ({...input,signal:undefined}))}
  const missedSignal=reconstruct(noSignal).at(-1)!
  expect(missedSignal).toMatchObject({outcome:'finished',events:[{rule:'signal'}]})
  expect(assess(missedSignal).suggestion).toBe(variant.id)
})

it.each(routes)('identifies taking a different exit from $exit and names the intended street', ({variant,exit}) => {
  let state = startRoundabout(85,variant)
  const other = routes[exit%routes.length].variant.id
  while (state.outcome === 'driving') {
    state = stepRoundabout(state,{...neutral,gas:state.tick>=230 && state.speed*3.6<27,brake:state.tick<230,
      steer:roundaboutSteering({...state,scenarioId:other})})
  }
  expect(state.outcome).toBe('off-route')
  expect(eventsFor(state).find(event => event.title === roundabout.rules.exit.title)?.tip)
    .toContain(roundaboutRoute(variant.id).target.outgoing.street.name)
})

it.each(['south','missing'])('rejects unusable destination %s', destination => {
  const file = structuredClone(roundabout)
  file.scenarios.first.destination = destination
  expect(() => readRoundaboutNetwork(file)).toThrow('.destination')
})

it('explains an early signal for the third exit even after the first exit has passed', () => {
  let state = startRoundabout(85,roundabout.scenarios.third)
  let signalled = false
  while (state.outcome === 'driving') {
    const input: Input = {...neutral,gas:state.tick>=230 && state.speed*3.6<27,brake:state.tick<230,steer:roundaboutSteering(state)}
    if (!signalled && state.phase === 'past-first') {
      input.signal = 'right'
      signalled = true
    }
    state = stepRoundabout(state,input)
  }
  expect(state.outcome).toBe('finished')
  expect(eventsFor(state,'sv').find(e=>e.title==='Blinkers visades för tidigt')?.tip).toContain('den andra avfarten')
  expect(eventsFor(state,'en').find(e=>e.title==='Exit signal given too early')?.tip).toContain('second exit')
  expect(eventsFor(state)).toContainEqual(expect.objectContaining({
    title:'Poistumismerkki liian aikaisin',tip:'Näytä oikeaa vilkkua ohitettuasi toisen liittymän.',
  }))
})
