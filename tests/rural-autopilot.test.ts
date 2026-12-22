import { expect, it } from 'vitest'
import { ruralTour, startRuralTour, stepRuralTour } from '../src/sim/rural-tour'
import { ruralAutopilot, ruralSkipTarget } from '../src/sim/rural-autopilot'
import { generatedRoads } from '../src/content/generated-exam-roads'

it('drives the generated rural leg to the next situation without breaking a rule', () => {
  for (let seed = 0; seed < generatedRoads.length; seed++) {
    let s = startRuralTour(seed, ruralTour.scenarios.generated.id)
    const target = ruralSkipTarget(s)
    expect(target, 'seed ' + seed).toBeGreaterThan(s.distance)
    while (s.outcome === 'driving' && s.distance < target! && s.tick < 60 * 600) s = stepRuralTour(s, ruralAutopilot(s))
    expect(s.outcome, 'seed ' + seed).toBe('driving')
    expect(s.events, 'seed ' + seed).toEqual([])
    expect(s.distance).toBeGreaterThanOrEqual(target!)
  }
})

it('offers no skip on the short rural lessons', () => {
  expect(ruralSkipTarget(startRuralTour(1))).toBeUndefined()
})

it('requires drive gear and a released parking brake before taking control',()=>{
  const s=startRuralTour(0,ruralTour.scenarios.generated.id)
  expect(ruralSkipTarget({...s,parkingBrake:true})).toBeUndefined()
  for(const gear of ['P','R','N'] as const) expect(ruralSkipTarget({...s,gear})).toBeUndefined()
  expect(ruralSkipTarget(s)).toBe(5100)
  expect(ruralSkipTarget({...s,distance:4950})).toBeUndefined()
})

it('keeps to the rules through limit changes all the way to the finish', () => {
  for (let seed = 0; seed < generatedRoads.length; seed++) {
    let s = startRuralTour(seed, ruralTour.scenarios.generated.id)
    while (s.outcome === 'driving') s = stepRuralTour(s, ruralAutopilot(s))
    expect([seed, s.outcome, s.events]).toEqual([seed, 'finished', []])
  }
})
