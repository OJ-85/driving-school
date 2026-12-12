import type { DrivingGamepad } from './gamepad'

export type Devices = readonly (DrivingGamepad | null)[]
export interface Travel {
  device: string
  kind: 'axis' | 'button'
  channel: number
  rest: number
  end: number
}
export interface WheelProfile {
  version: 1
  left: Travel
  right: number
  gas: Travel
  brake: Travel
  /** Optional: a wheel set without a clutch pedal uses the keyboard clutch. */
  clutch?: Travel
}

export function sameControl(a: Travel, b: Travel) {
  return a.device === b.device && a.kind === b.kind && a.channel === b.channel
}

function deviceFor(devices: Devices, id: string) {
  const match = devices.find(p => p?.connected && p.id === id)
  if (match && !devices.some(p => p?.connected && p.index !== match.index && p.id === id)) return match
}

function value(pad: DrivingGamepad, input: Travel) {
  return input.kind === 'axis' ? pad.axes[input.channel] : pad.buttons[input.channel]?.value
}

export function neutralControls(devices: Devices) {
  const controls: Travel[] = []
  for (const pad of devices) {
    if (!pad?.connected || !deviceFor(devices, pad.id)) continue
    const add = (kind: Travel['kind'], channel: number, rest: number) => {
      if (Number.isFinite(rest)) controls.push({device: pad.id, kind, channel, rest, end: rest})
    }
    pad.axes.forEach((v, n) => add('axis', n, v))
    pad.buttons.forEach((b, n) => add('button', n, b.value))
  }
  return controls
}

const minimumTravel = 0.18
export function captureTravel(neutral: readonly Travel[], devices: Devices, allow: (input: Travel) => boolean) {
  let best: Travel | undefined
  let distance = minimumTravel
  for (const input of neutral) {
    if (!allow(input)) continue
    const pad = deviceFor(devices, input.device)
    if (!pad) continue
    const end = value(pad, input)
    if (Math.abs(end - input.rest) > distance) {
      best = {...input, end}
      distance = Math.abs(end - input.rest)
    }
  }
  return best
}

function opposite(a: number, rest: number, b: number) {
  return (a - rest) * (b - rest) < 0
}

export function validProfile(p: WheelProfile) {
  const valid = (t: Travel) => t && typeof t.device === 'string' && t.device.length > 0 &&
    (t.kind === 'axis' || t.kind === 'button') && Number.isSafeInteger(t.channel) && t.channel >= 0 &&
    [t.rest, t.end].every(v => Number.isFinite(v) && v >= (t.kind === 'axis' ? -1 : 0) && v <= 1) &&
    Math.abs(t.rest - t.end) > minimumTravel
  return p?.version === 1 && valid(p.left) && p.left.kind === 'axis' &&
    valid({...p.left, end: p.right}) && opposite(p.left.end, p.left.rest, p.right) &&
    valid(p.gas) && valid(p.brake) && !sameControl(p.left, p.gas) && !sameControl(p.left, p.brake) &&
    (!sameControl(p.gas, p.brake) || (p.gas.rest === p.brake.rest && opposite(p.gas.end, p.gas.rest, p.brake.end))) &&
    (p.clutch === undefined || (valid(p.clutch) && [p.left, p.gas, p.brake].every(t => !sameControl(t, p.clutch!))))
}

function fraction(raw: number, rest: number, end: number) {
  const position = (raw - rest) / (end - rest)
  return Math.max(0, Math.min(1, (position - 0.02) / 0.98))
}

export function wheelInput(profile: WheelProfile, devices: Devices) {
  const wheel = deviceFor(devices, profile.left.device)
  const accelerator = deviceFor(devices, profile.gas.device)
  const pedal = deviceFor(devices, profile.brake.device)
  if (!wheel || !accelerator || !pedal) return
  const turn = value(wheel, profile.left), gas = value(accelerator, profile.gas), brake = value(pedal, profile.brake)
  if (![turn, gas, brake].every(Number.isFinite)) return
  const clutchDevice = profile.clutch && deviceFor(devices, profile.clutch.device)
  const clutchRaw = clutchDevice && profile.clutch ? value(clutchDevice, profile.clutch) : NaN
  return {
    id: 'wheel:' + [wheel.index, accelerator.index, pedal.index].join('/'),
    name: wheel.id,
    steer: fraction(turn, profile.left.rest, profile.right) - fraction(turn, profile.left.rest, profile.left.end),
    gas: fraction(gas, profile.gas.rest, profile.gas.end),
    brake: fraction(brake, profile.brake.rest, profile.brake.end),
    // 1 is fully pressed, which disconnects the engine, as in the simulation.
    clutch: profile.clutch && Number.isFinite(clutchRaw) ? fraction(clutchRaw, profile.clutch.rest, profile.clutch.end) : undefined,
  }
}
