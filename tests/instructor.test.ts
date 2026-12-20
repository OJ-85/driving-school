import { beforeAll, describe, expect, it } from 'vitest'
import { correctionCue, currentRemark, lessonOpening, readInstructorLevel } from '../src/learning/instructor'
import voice from '../src/content/instructor-voice.json'
import { lessons } from '../src/learning/lessons'
import { riskLessons } from '../src/content/risk-lessons'
import { eventsFor, type RatedEvent } from '../src/learning/assessment'
import { startPractice } from '../src/sim/practice'
import { HZ, neutral, type Input } from '../src/sim/vehicle'
import { cycleTurn, startCycleTurn, stepCycleTurn } from '../src/sim/cycle-turn'
import { leftTurn, startLeftTurn, stepLeftTurn } from '../src/sim/left-turn'
import { startRoundabout, stepRoundabout } from '../src/sim/roundabout'
import { roundabout, roundaboutSteering } from '../src/sim/roundabout-road'
import { prepareCollisions } from '../src/sim/collisions'
import { keyboardSteer } from '../src/controls/steering'
import { turnCue } from '../src/view/exercises'
import { bendSpeed } from '../src/view/instructor'

const remark = (tick: number, severity: RatedEvent['severity']): RatedEvent => ({
  tick, severity, area: 'Muiden huomioiminen', section: '27 §', title: 'Suojatie', tip: 'Seuraa jalankulkijaa.',
})

describe('practice instructor', () => {
  beforeAll(prepareCollisions)
  // Use the rounded dashboard reading, a held steering key and normal pedal
  // inputs. A raw full-lock input would bypass the keyboard speed constraint.
  it.each(['first','standard','third'] as const)('supports the %s exit at the suggested practice pace', route => {
    let s = startRoundabout(85, roundabout.scenarios[route])
    let steer = 0, signalled = false
    const indicate = {first:'approach',standard:'past-first',third:'past-second'}[route]
    while (s.outcome === 'driving') {
      steer = keyboardSteer(steer, roundaboutSteering(s), s.speed)
      const pace = bendSpeed(s, 'all') ?? Infinity
      const input: Input = {...neutral, steer, look:s.tick < 12 ? -1 : 0, brake:s.tick < 230,
        gas:s.tick >= 230 && Math.round(s.speed*3.6) < Math.min(pace,28)}
      if (!signalled && s.phase === indicate) { input.signal = 'right'; signalled = true }
      s = stepRoundabout(s, input)
    }
    expect(s).toMatchObject({outcome:'finished', events:[]})
  })
  it.each(['standard','scooter'] as const)('can turn after the %s rider at the suggested practice pace', variant => {
    let s = startCycleTurn(85, cycleTurn.scenarios[variant])
    let steer = 0
    while (s.outcome === 'driving') {
      const cue = turnCue(s)
      steer = keyboardSteer(steer, cue.startsWith('Ohjaa oikealle') ? 1 : cue.startsWith('Ohjaa vasemmalle') ? -1 : 0, s.speed)
      const pace = bendSpeed(s, 'all') ?? Infinity
      const input: Input = {...neutral, steer, brake:s.tick < 330, gas:s.tick >= 330 && Math.round(s.speed*3.6) < pace}
      if (s.tick === 2) input.signal = 'right'
      if (s.tick === 50) input.check = 'mirror-right'
      if (s.tick === 60) input.check = 'shoulder-right'
      s = stepCycleTurn(s, input)
    }
    expect(s).toMatchObject({outcome:'finished', events:[]})
  })
  it.each([['standard',30],['standard',400],['protected',540]] as const)(
    'follows the practice pace through a %s left turn after waiting %i ticks', (variant,wait) => {
      let s = startLeftTurn(85,leftTurn.scenarios[variant])
      let steer = 0, cleared = false
      while (s.outcome === 'driving') {
        const cue = turnCue(s)
        steer = keyboardSteer(steer, cue.startsWith('Ohjaa oikealle') ? 1 : cue.startsWith('Ohjaa vasemmalle') ? -1 : 0, s.speed)
        const pace = bendSpeed(s,'all')
        if (s.turnComplete) {
          expect(pace).toBeUndefined()
          cleared = true
        } else expect(pace).toBe(14)
        const input: Input = {...neutral,steer,brake:s.tick<wait,gas:s.tick>=wait && Math.round(s.speed*3.6)<(pace ?? Infinity)}
        if (s.tick===2) input.signal='left'
        if (s.tick===5) input.check='mirror-left'
        if (s.tick===10) input.check='shoulder-left'
        s = stepLeftTurn(s,input)
      }
      expect(cleared).toBe(true)
      expect(s).toMatchObject({outcome:'finished',events:[]})
      expect(s.speed*3.6).toBeGreaterThan(20)
    })
  it('coaches the turn until aligned and the single-lane roundabout until the exit', () => {
    const turn = startCycleTurn(), circle = startRoundabout()
    expect(bendSpeed(turn, 'all')).toBe(14)
    expect(bendSpeed({...turn, x: 8, heading: 1}, 'all')).toBe(14)
    expect(bendSpeed({...turn, x: 10, heading: Math.PI / 2}, 'all')).toBeUndefined()
    expect(bendSpeed(circle, 'all')).toBe(18)
    expect(bendSpeed({...circle, phase: 'past-first'}, 'all')).toBe(18)
    expect(bendSpeed({...circle, phase: 'exit'}, 'all')).toBeUndefined()
    expect(bendSpeed(startRoundabout(85, roundabout.scenarios.twoLane), 'all')).toBeUndefined()
    for (const drive of [circle,turn,startLeftTurn(),startLeftTurn(85,leftTurn.scenarios.protected)]) {
      expect(bendSpeed(drive, 'off')).toBeUndefined()
      expect(bendSpeed(drive, 'serious')).toBeUndefined()
      expect(bendSpeed({...drive, outcome:'finished'}, 'all')).toBeUndefined()
    }
    expect(bendSpeed(undefined, 'all')).toBeUndefined()
  })
  it('uses the practice default for absent or invalid preferences', () => {
    expect([null, 'unknown', 'all', 'off', 'serious'].map(readInstructorLevel)).toEqual(['all', 'all', 'all', 'off', 'serious'])
  })
  it('gives priority to severity, then recency, with a stable tie on simultaneous rules', () => {
    const serious = remark(6, 'vakava virhe'), tie = remark(6, 'vakava virhe'), newer = remark(7, 'vakava virhe')
    const danger = remark(10, 'vaaratilanne')
    const events = [remark(1, 'huomio'), serious, tie, newer, danger]
    expect(currentRemark(events, 6, 'all')).toBe(serious)
    expect(currentRemark(events, 7, 'serious')).toBe(newer)
    expect(currentRemark(events, 10, 'serious')).toBe(danger)
    expect(currentRemark(events, 10, 'off')).toBeUndefined()
    expect(currentRemark(events.slice(0, 1), 1, 'serious')).toBeUndefined()
    expect(currentRemark([remark(1, 'virhe')], 1, 'serious')).toBeUndefined()
  })
  it('expires on simulation time and releases a later lower-priority remark', () => {
    const serious = remark(10, 'vakava virhe'), minor = remark(20, 'virhe')
    const events = [serious, minor]
    expect(currentRemark(events, 9, 'all')).toBeUndefined()
    expect(currentRemark(events, 10 + 6 * HZ - 1, 'all')).toBe(serious)
    expect(currentRemark(events, 10 + 6 * HZ, 'all')).toBe(minor)
    expect(currentRemark(events, 20 + 6 * HZ, 'all')).toBeUndefined()
  })
  it('ignores inherited remarks through the takeover tick and keeps the configured severity level', () => {
    const prior=remark(48,'vaaratilanne'),boundary=remark(132,'vakava virhe')
    const fresh=remark(142,'virhe'),serious=remark(144,'vakava virhe')
    const events=[prior,boundary,fresh,serious]
    expect(currentRemark(events,132,'all',132)).toBeUndefined()
    expect(currentRemark(events,142,'all',132)).toBe(fresh)
    expect(currentRemark(events,142,'serious',132)).toBeUndefined()
    expect(currentRemark(events,144,'serious',132)).toBe(serious)
    expect(currentRemark(events,144,'off',132)).toBeUndefined()
    expect(currentRemark(events,144,'all',0)).toBe(prior)
    expect(currentRemark(events,144,'all')).toBe(prior)
  })
  it('ships one local recording per caption and an opening for every guided lesson', () => {
    const files = Object.keys(import.meta.glob('/src/audio/fi/instructor/*.mp3', { query:'?url' })).sort()
    expect(files).toEqual(Object.keys(voice).map(cue => '/src/audio/fi/instructor/' + cue + '.mp3').sort())
    for (const lesson of [...lessons, ...riskLessons]) expect(lessonOpening(lesson.number)).toBe('lesson-' + lesson.number)
    expect(lessonOpening(undefined)).toBeUndefined()
    expect(lessonOpening(999)).toBeUndefined()
  })
  it('matches recorded sentences in the live rule text including measured clearance and speed', () => {
    type Rules = Record<string, {tip: string}>
    const content = import.meta.glob<Rules | {rules: Rules}>('../src/content/*.json', {eager:true, import:'default'})
    for (const [cue, caption] of Object.entries(voice)) {
      if (cue.startsWith('lesson-') || cue === 'course-reverse' || cue === 'roundabout-early-third') continue
      const split = cue.lastIndexOf('-')
      const file = content['../src/content/' + cue.slice(0, split) + '.json']
      const rules = (file.rules ?? file) as Rules
      const tip = rules[cue.slice(split + 1)].tip
      expect(tip).toContain(caption)
      expect(correctionCue('Väli oli 45 cm ja ajonopeus 22 km/h. ' + tip)).toBe(cue)
    }
  })
  it('also explains the reverse observation event on the closed course', () => {
    const state = { ...startPractice(), uncheckedReverseTick: 12, tick: 20 }
    const tip = currentRemark(eventsFor(state), state.tick, 'all')!.tip
    expect(correctionCue(tip)).toBe('course-reverse')
  })
})
