import { HZ } from './intersection'
import { advanceSession, startRecording, type Recording } from './replay'

type Session = ReturnType<typeof startRecording>

// A replay review used to keep every simulated tick for as long as the review
// stayed open (about 48 MB per ten minutes of driving). Keep one keyframe per
// second instead and re-simulate the ticks between them on demand. The simulation is deterministic, so a re-simulated
// frame equals the one the drive produced.
export class ReplayFrames {
  readonly length: number
  // Playback, the timeline and the developer view's event marks revisit a few frames.
  private readonly recent = new Map<number, Session>()

  private constructor(private readonly record: Recording, private readonly keyframes: Session[], readonly last: Session, readonly every: number) {
    this.length = record.inputs.length + 1
    this.remember(this.length - 1, last)
  }

  /** Re-simulates the drive, keeping only keyframes. */
  static fromRecording(record: Recording, every = HZ) {
    let state = startRecording(record)
    const keyframes = [state]
    record.inputs.forEach((input, i) => {
      state = advanceSession(state, input, record.version)
      if ((i + 1) % every === 0) keyframes.push(state)
    })
    return new ReplayFrames(record, keyframes, state, every)
  }

  /** Keeps keyframes from frames that were already simulated, so the rest can be freed. */
  static fromFrames(record: Recording, frames: readonly Session[], every = HZ) {
    if (frames.length !== record.inputs.length + 1) throw Error('Frames do not match the recording.')
    return new ReplayFrames(record, frames.filter((_, i) => i % every === 0), frames[frames.length - 1], every)
  }

  at(index: number): Session | undefined {
    if (index < 0) index += this.length
    if (!Number.isInteger(index) || index < 0 || index >= this.length) return undefined
    const cached = this.recent.get(index)
    if (cached) {
      this.remember(index, cached)
      return cached
    }
    // Step on from the nearest earlier frame at hand: a keyframe or a recent frame.
    let from = Math.floor(index / this.every) * this.every
    let frame = this.keyframes[from / this.every]
    for (const [i, f] of this.recent) if (i > from && i < index) { from = i; frame = f }
    while (from < index) {
      frame = advanceSession(frame, this.record.inputs[from], this.record.version)
      from++
      if (from === index - 1) this.remember(from, frame)
    }
    this.remember(index, frame)
    return frame
  }

  private remember(index: number, frame: Session) {
    this.recent.delete(index)
    this.recent.set(index, frame)
    if (this.recent.size > 8) this.recent.delete(this.recent.keys().next().value!)
  }
}
