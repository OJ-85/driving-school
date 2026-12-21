export const gazeLabels = {
  forward: 'Eteen',
  left: 'Vasemmalle',
  right: 'Oikealle',
  up: 'Ylös',
  down: 'Alas',
  'mirror-left': 'Vasen sivupeili',
  'mirror-center': 'Taustapeili',
  'mirror-right': 'Oikea sivupeili',
  'shoulder-left': 'Vasemman olan yli',
  'shoulder-right': 'Oikean olan yli',
} as const
export type Gaze = keyof typeof gazeLabels
export type Check = Extract<Gaze, `mirror-${string}` | `shoulder-${string}`>
export type TurnCheck='mirror'|'shoulder'
export interface TurnObservationFault {
  rule:'turnObservation'
  side:'left'|'right'
  missed:TurnCheck
  checkedAt?:number
  tick:number
  street:string
  position:{x:number;z:number}
}
export function turnCheck(side:'left'|'right',gaze:Gaze):TurnCheck|undefined {
  if (gaze===`shoulder-${side}`) return 'shoulder'
  if (gaze===`mirror-${side}` || (side==='left' && gaze==='mirror-center')) return 'mirror'
}
export interface HeadPose { yaw: number, pitch: number } // Degrees relative to the forward cockpit view.
export const headLimits = { yaw: 150, pitch: 45 } as const
export function validHeadPose(value: unknown): value is HeadPose {
  if (!value || typeof value !== 'object' || !('yaw' in value) || !('pitch' in value)) return false
  return typeof value.yaw === 'number' && Math.abs(value.yaw) <= headLimits.yaw &&
    typeof value.pitch === 'number' && Math.abs(value.pitch) <= headLimits.pitch
}
export function isCheck(value: string): value is Check {
  return Object.hasOwn(gazeLabels, value) && (value.startsWith('mirror-') || value.startsWith('shoulder-'))
}

export function gazeTarget(input: { look: -1 | 0 | 1, check?: Check, head?: HeadPose }): Gaze {
  if (input.check) return input.check
  if (input.look < 0) return 'left'
  if (input.look > 0) return 'right'
  if (input.head) {
    const {yaw, pitch} = input.head
    if (pitch >= 25) return 'up'
    if (pitch <= -25) return 'down'
    if (Math.abs(yaw) >= 110) return yaw < 0 ? 'shoulder-left' : 'shoulder-right'
    if (Math.abs(yaw) >= 45) return yaw < 0 ? 'left' : 'right'
  }
  return 'forward'
}

export function observationLog(frames: readonly { tick: number, gaze: Gaze }[]) {
  const entries: { tick: number, gaze: Gaze }[] = []
  let previous: Gaze = 'forward'
  for (const { tick, gaze } of frames) {
    if (gaze !== previous && gaze !== 'forward') entries.push({ tick, gaze })
    previous = gaze
  }
  return entries
}
