import { describe, expect, it } from 'vitest'
import { actions, assignKey, defaultKeys, defaultLabel, keyName, readBindings } from '../src/controls/bindings'

describe('driving key bindings', () => {
  it('swaps an occupied key and preserves one reachable key for every action', () => {
    const next = assignKey(defaultKeys, 'brake', 'KeyA')
    expect(next).toMatchObject({ brake: 'KeyA', steerLeft: 'ArrowDown' })
    expect(new Set(Object.values(next)).size).toBe(actions.length)
    expect(defaultKeys.brake).toBe('ArrowDown')
    expect(assignKey(next, 'brake', 'Tab')).toBe(next)
  })
  it('loads saved choices and fills in actions missing from an older layout', () => {
    expect(readBindings(JSON.stringify({version:1, keys:{ gas:'KeyW' }}))).toEqual({ ...defaultKeys, gas:'KeyW' })
    expect(readBindings(JSON.stringify({version:1, keys:assignKey(defaultKeys, 'pause', 'Space')})).pause).toBe('Space')
  })
  it.each([null, '[]', '{', '{"version":2,"keys":{"gas":"KeyW"}}', '{"version":1,"keys":{"gas":"KeyA"}}',
    '{"version":1,"keys":{"pause":"Tab"}}'])('recovers a usable layout from %s', raw => {
    expect(readBindings(raw)).toEqual(defaultKeys)
  })
  it('keeps older H and F assignments when adding the night controls', () => {
    const keys = readBindings(JSON.stringify({version:1,keys:{gas:'KeyH',brake:'KeyF'}}))
    expect(keys).toMatchObject({gas:'KeyH',brake:'KeyF'})
    expect(new Set(Object.values(keys)).size).toBe(actions.length)
  })
  it('preserves older assignments to the fog and hazard light keys', () => {
    const keys = readBindings(JSON.stringify({version:1,keys:{gas:'KeyG',brake:'KeyJ',neutral:'KeyB'}}))
    expect(keys).toMatchObject({gas:'KeyG',brake:'KeyJ',neutral:'KeyB'})
    expect(new Set(Object.values(keys)).size).toBe(actions.length)
  })
  it('distinguishes top-row digits, keypad digits and arrow keys in instructions', () => {
    expect([defaultLabel('park'), keyName('Numpad5'), defaultLabel('gas'), keyName('Space')]).toEqual(['5','Num 5','↑','Välilyönti'])
  })
})
