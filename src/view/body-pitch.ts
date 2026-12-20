import { HZ } from '../sim/vehicle'

// Suspension follows acceleration on the simulation clock, even when a paint
// covers several ticks. Use the same precision as the compact replay track.
export function nextPitch(previous:number, before:number, after:number) {
  const acceleration = (after - before) * HZ
  const target = Math.max(-0.03, Math.min(0.02, acceleration * 0.0035))
  return Math.fround(previous + (target - previous) * (6 / HZ))
}

export function pitchTrack(frames:readonly {speed:number}[]) {
  const pitch = new Float32Array(frames.length)
  for (let i=1; i<frames.length; i++) {
    pitch[i] = nextPitch(pitch[i-1], frames[i-1].speed, frames[i].speed)
  }
  return pitch
}
