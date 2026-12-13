import { describe, expect, it } from 'vitest'
import { actions, assignAlternate, assignKey, cleanAlternates, defaultAlternates, defaultKeys, defaultLabel, keyName, readAlternates, readBindings } from '../src/controls/bindings'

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

describe('second keys', () => {
  it('starts with W and S on the pedals, also for settings saved before second keys', () => {
    expect(readAlternates(null, defaultKeys)).toEqual(defaultAlternates)
    expect(readAlternates(JSON.stringify({version:1, keys:{}}), defaultKeys)).toEqual({ gas:'KeyW', brake:'KeyS' })
  })
  it('drops a second key that became a main key', () => {
    const bindings = assignKey(defaultKeys, 'horn', 'KeyW')
    expect(cleanAlternates(bindings, defaultAlternates)).toEqual({ brake:'KeyS' })
    expect(readAlternates(JSON.stringify({version:1, keys:{gas:'KeyW'}}), readBindings(JSON.stringify({version:1, keys:{gas:'KeyW'}})))).toEqual({ brake:'KeyS' })
  })
  it('sets, moves, clears and refuses second keys', () => {
    const steer = assignAlternate(defaultKeys, defaultAlternates, 'steerLeft', 'Numpad4')
    expect(steer).toEqual({ gas:'KeyW', brake:'KeyS', steerLeft:'Numpad4' })
    expect(assignAlternate(defaultKeys, steer, 'steerRight', 'Numpad4')).toEqual({ gas:'KeyW', brake:'KeyS', steerRight:'Numpad4' })
    expect(assignAlternate(defaultKeys, steer, 'gas', '')).toEqual({ brake:'KeyS', steerLeft:'Numpad4' })
    expect(assignAlternate(defaultKeys, steer, 'horn', 'KeyA')).toBe(steer)
    expect(assignAlternate(defaultKeys, steer, 'horn', 'Tab')).toBe(steer)
    expect(readAlternates(JSON.stringify({version:1, keys:defaultKeys, alternates:{...steer, horn:'KeyS'}}), defaultKeys)).toEqual(steer)
  })
})

