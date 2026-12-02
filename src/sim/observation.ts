export const gazeLabels = {
  forward: 'Eteen',
  left: 'Vasemmalle',
  right: 'Oikealle',
  'mirror-left': 'Vasen sivupeili',
  'mirror-center': 'Taustapeili',
  'mirror-right': 'Oikea sivupeili',
  'shoulder-left': 'Vasemman olan yli',
  'shoulder-right': 'Oikean olan yli',
} as const
export type Gaze = keyof typeof gazeLabels
export type Check = Exclude<Gaze, 'forward' | 'left' | 'right'>
export function isCheck(value: string): value is Check {
  return Object.hasOwn(gazeLabels, value) && value !== 'forward' && value !== 'left' && value !== 'right'
}

export function gazeTarget(input: { look: -1 | 0 | 1, check?: Check }): Gaze {
  if (input.check) return input.check
  if (input.look < 0) return 'left'
  if (input.look > 0) return 'right'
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
