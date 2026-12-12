import { beforeAll, expect, it } from 'vitest'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { course, drills, startPractice } from '../src/sim/practice'
import { advanceSession, newRecording } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it('requires engaged gears in motion, protects downshifts, and reproduces all four engagements in replay', async () => {
  let state = startPractice('gearChanges')
  const record = newRecording(42, drills.gearChanges.id)
  function step(input: Partial<Input>, ticks = 1) {
    for (let i = 0; i < ticks; i++) {
      if (state.outcome !== 'driving') throw Error('Run ended before the target')
      const controls = {...neutral,...input}
      const next = advanceSession(state,controls,record.version)
      if (next.world !== 'course') throw Error('Expected practice course')
      state = next
      record.inputs.push(controls)
    }
    return state.manual!.shift!
  }

  expect(step({manualGear:2}).rejected?.reason).toBe('clutch')
  step({clutch:1, selectGear:'D'})
  step({clutch:0.4, gas:true}, 100)
  step({clutch:0, gas:true}, 100)
  expect(state.manual?.shift?.engagedAt).toHaveLength(1)
  const firstRpm = state.manual!.shift!.rpm
  step({clutch:1, manualGear:2})
  expect(step({gas:true}, 4).engagedAt).toHaveLength(1)
  expect(step({clutch:0, gas:true}).rpm).toBeLessThan(firstRpm)
  while (state.speed < 6.8) step({gas:true})
  const speedBefore = state.speed
  expect(step({clutch:1, selectGear:'D'})).toMatchObject({selected:2, rejected:{reason:'speed'}})
  expect(state.speed).toBeCloseTo(speedBefore, 1)
  step({manualGear:3})
  expect(step({clutch:0, gas:true}).engagedAt).toHaveLength(3)
  while (state.speed < 8) step({gas:true})
  while (state.speed > 5) step({brake:true})
  step({clutch:1, manualGear:2})
  expect(step({clutch:0}).engagedAt).toHaveLength(4)
  while (state.z > course.shiftBay.z + 4) step({gas:0.4})
  step({clutch:1, brake:true}, 150)
  step({selectGear:'N'})
  expect(state.outcome).toBe('finished')
  expect(assess(state).events).toEqual([])
  const saved = packReplay(record)
  for (const [i,tick] of state.manual!.shift!.engagedAt.entries())
    expect((await playRecording(saved,tick)).state).toMatchObject({manual:{shift:{selected:[1,2,3,2][i]}}})
  expect((await playRecording(saved)).state).toEqual(state)
})

it('reports a missed shift sequence in the bay and stalls in an unsuitable gear', () => {
  const initial = startPractice('gearChanges')
  const missed = advanceSession({...initial,z:course.shiftBay.z},neutral, 12)
  expect(missed).toMatchObject({outcome:'off-route',eventTick:1})
  const report = assess(missed)
  expect(report.events[0]).toMatchObject({tick:1, title:'Vaihdesarja jäi kesken'})
  for (const [language, title] of [['sv','Växelföljden blev ofullständig'], ['en','Gear sequence incomplete']] as const) {
    const saved = translateSavedAssessment(report, missed, language)
    expect(saved.events).toEqual(assess(missed, language).events)
    expect(saved.events[0]).toMatchObject({tick:1, title, severity:report.events[0].severity})
    expect(saved.scores.map(score => score.grade)).toEqual(report.scores.map(score => score.grade))
  }
  const selected = advanceSession(initial,{...neutral,clutch:1,manualGear:3}, 12)
  expect(advanceSession(selected,{...neutral,clutch:0}, 12)).toMatchObject({manual:{running:false, stalls:[2]}})
})
