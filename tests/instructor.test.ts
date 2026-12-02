import { describe, expect, it } from 'vitest'
import { currentRemark, readInstructorLevel } from '../src/learning/instructor'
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
  it('also explains the reverse observation event on the closed course', () => {
    const state = { ...startPractice(), uncheckedReverseTick: 12, tick: 20 }
    expect(currentRemark(eventsFor(state), state.tick, 'all')?.tip).toContain('olan yli')
  })
})
