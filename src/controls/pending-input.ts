import type { Gear, Input } from '../sim/vehicle'

/**
 * Button and key presses that act once: they are kept here until the next simulation tick,
 * merged into that tick's input and then cleared.
 */
export type PendingInput = Partial<Pick<Input,
  'manualGear' | 'clutch' | 'restart' | 'parkingDisc' | 'parkingBrake' | 'hazardLights' | 'signal' |
  'frontFog' | 'rearFog' | 'demister' | 'wipers' | 'highBeam' | 'spotHazard'>> & {
  /** Gear chosen with the brake state at the moment of the press. */
  gear?: { gear: Gear, brake: Input['brake'] }
  horn?: boolean
}
