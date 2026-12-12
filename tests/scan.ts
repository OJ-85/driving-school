import type { Input } from '../src/sim/vehicle'

// Test drivers look left and right on the first two ticks, as the graded side-street scan requires.
export function scanned<T extends Input>(tick: number, input: T): T {
  if (input.look) return input
  return tick === 0 ? { ...input, look: -1 } : tick === 1 ? { ...input, look: 1 } : input
}
