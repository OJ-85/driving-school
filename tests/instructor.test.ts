import { describe, expect, it } from 'vitest'
import { correctionCue, currentRemark, lessonOpening, readInstructorLevel } from '../src/learning/instructor'
import voice from '../src/content/instructor-voice.json'
import { lessons } from '../src/learning/lessons'
import { riskLessons } from '../src/content/risk-lessons'
import { eventsFor, type RatedEvent } from '../src/learning/assessment'
import { startPractice } from '../src/sim/practice'
import { HZ } from '../src/sim/vehicle'

const remark = (tick: number, severity: RatedEvent['severity']): RatedEvent => ({
  tick, severity, area: 'Muiden huomioiminen', section: '27 §', title: 'Suojatie', tip: 'Seuraa jalankulkijaa.',
})

describe('practice instructor', () => {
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
