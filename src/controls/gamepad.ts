import { controllerText } from '../content/controller-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { Action } from './bindings'
import type { Check } from '../sim/observation'
import type { Devices, WheelProfile, wheelInput } from './wheel'

export type DrivingGamepad = Pick<Gamepad, 'index' | 'mapping' | 'id' | 'connected' | 'axes' | 'buttons'>

const buttons: ReadonlyArray<readonly [number, Action]> = [
  [0, 'drive'], [1, 'reverse'], [2, 'neutral'], [3, 'park'],
  [4, 'signalLeft'], [5, 'signalRight'], [8, 'hazardLights'], [9, 'pause'],
  [10, 'headlights'], [13, 'spotHazard'],
]

function stick(value = 0) {
  const magnitude = Math.abs(value)
  return magnitude <= 0.12 ? 0 : Math.sign(value) * Math.min(1, (magnitude - 0.12) / 0.88)
}

export function createGamepad(read: () => Devices, status: (message: string) => void,
  calibratedWheel?: (devices: Devices) => { profile: WheelProfile, input: ReturnType<typeof wheelInput> } | undefined) {
  let device: number | string | undefined
  let previous = new Set<number>()
  let lastMessage = ''
  let unavailable = false

  return (language: LessonLanguage = 'fi') => {
    let devices: readonly (DrivingGamepad | null)[] = []
    if (!unavailable) {
      try { devices = read() } catch { unavailable = true }
    }
    const calibration = calibratedWheel?.(devices)
    const wheel = calibration?.input
    const profile = calibration?.profile
    const supported = (pad: DrivingGamepad | null): pad is DrivingGamepad =>
      !!pad?.connected && pad.mapping === 'standard' &&
      (!profile || (pad.id !== profile.left.device && pad.id !== profile.gas.device && pad.id !== profile.brake.device))
    const pad = wheel ? undefined : devices.find(p => supported(p) && p.index === device) ?? devices.find(supported)
    const next = wheel?.id ?? pad?.index
    const changed = device !== next
    const disconnected = changed && device !== undefined
    device = next
    const copy = controllerText[language]
    const message = wheel ? copy.usingWheel + wheel.name : pad ? copy.usingPad + pad.id
      : unavailable ? copy.unavailable : profile ? copy.connectBoth
      : devices.some(p => p?.connected) ? copy.nonstandard : copy.connect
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
    return { actions, disconnected, gas: wheel?.gas ?? trigger(7), brake: wheel?.brake ?? trigger(6),
      steer: wheel?.steer ?? stick(pad?.axes[0]), wheel: !!wheel, connected: !!(wheel || pad), look, check } as const
  }
}
