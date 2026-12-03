import type { Action } from './bindings'
import type { Check } from '../sim/observation'

export type DrivingGamepad = Pick<Gamepad, 'index' | 'mapping' | 'id' | 'connected' | 'axes' | 'buttons'>

const buttons: ReadonlyArray<readonly [number, Action]> = [
  [0, 'drive'], [1, 'reverse'], [2, 'neutral'], [3, 'park'],
  [4, 'signalLeft'], [5, 'signalRight'], [9, 'pause'],
  [10, 'headlights'], [13, 'spotHazard'],
]

function stick(value = 0) {
  const magnitude = Math.abs(value)
  return magnitude <= 0.12 ? 0 : Math.sign(value) * Math.min(1, (magnitude - 0.12) / 0.88)
}

export function createGamepad(read: () => readonly (DrivingGamepad | null)[], status: (message: string) => void) {
  let index: number | undefined
  let previous = new Set<number>()
  let lastMessage = ''
  let unavailable = false

  return () => {
    let devices: readonly (DrivingGamepad | null)[] = []
    if (!unavailable) {
      try { devices = read() } catch { unavailable = true }
    }
    const supported = (pad: DrivingGamepad | null): pad is DrivingGamepad => !!pad?.connected && pad.mapping === 'standard'
    const pad = devices.find(p => supported(p) && p.index === index) ?? devices.find(supported)
    const changed = index !== pad?.index
    const disconnected = changed && index !== undefined
    index = pad?.index
    const message = pad ? 'Peliohjain käytössä: ' + pad.id
      : unavailable ? 'Peliohjaimen käyttö ei ole mahdollista tässä selaimessa.'
      : devices.some(p => p?.connected) ? 'Selain ei tunnistanut ohjaimen vakioasettelua.'
      : 'Kytke peliohjain ja paina sen painiketta.'
    if (message !== lastMessage) { status(message); lastMessage = message }
    const down = new Set<number>()
    pad?.buttons.forEach((b, n) => { if (b.pressed) down.add(n) })
    const actions = changed ? [] : buttons.filter(([n]) => down.has(n) && !previous.has(n)).map(([, action]) => action)
    previous = down
    const horizontal = pad?.axes[2] ?? 0
    const look = horizontal < -0.5 ? -1 : horizontal > 0.5 ? 1 : 0
    let check: Check | undefined
    if (down.has(11) && look) check = look < 0 ? 'shoulder-left' : 'shoulder-right'
    else if (down.has(14)) check = 'mirror-left'
    else if (down.has(15)) check = 'mirror-right'
    else if (down.has(12)) check = 'mirror-center'
    const trigger = (n: number) => {
      const value = pad?.buttons[n]?.value ?? 0
      return value > 0.02 ? Math.min(value, 1) : 0
    }
    return { actions, disconnected, gas: trigger(7), brake: trigger(6), steer: stick(pad?.axes[0]), look, check } as const
  }
}
