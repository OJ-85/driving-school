import type { HazardClip } from './hazard-catalog'
import { reconstruct, supportedReplayVersion, type Recording } from '../sim/replay'
import { checkedInput } from '../sim/drive-input'
import { HZ } from '../sim/vehicle'

export { hazardClips, clipPassKey, type HazardClip } from './hazard-catalog'

// Cue points are authored on the source drive's 60 Hz clock, including any trimmed lead-in.
export function clipRecording(clip: HazardClip) {
  if (!supportedReplayVersion(clip.version)) throw Error('Tuntematon klippiversio.')
  const record: Recording = {version:clip.version,scenarioId:clip.scenarioId,seed:clip.seed,inputs:[]}
  for (const {ticks,...controls} of clip.runs) {
    if (!Number.isSafeInteger(ticks) || ticks < 1) throw Error('Virheellinen klipin kesto.')
    const input = checkedInput(controls, 'Riskiklipin '+clip.id+' jakso', true)
    for (let i=0; i<ticks; i++) record.inputs.push(input)
  }
  return record
}

export function clipFrames(clip: HazardClip) {
  const record = clipRecording(clip)
  const frames = reconstruct(record)
  if (![clip.start,clip.onset,clip.deadline].every(Number.isSafeInteger) ||
    !(0 <= clip.start && clip.start < clip.onset && clip.onset <= clip.deadline && clip.deadline < record.inputs.length) ||
    frames.at(-1)!.tick !== record.inputs.length) throw Error('Klipin havaintoikkuna tai kesto on virheellinen.')
  return frames.slice(clip.start)
}

export function clipTiming(clip: HazardClip, frame: number | null) {
  const onset = clip.onset - clip.start, deadline = clip.deadline - clip.start
  if (frame === null) return {onset,deadline,result:'missed' as const,offset:null}
  if (frame < onset) return {onset,deadline,result:'early' as const,offset:onset-frame}
  if (frame > deadline) return {onset,deadline,result:'late' as const,offset:frame-deadline}
  return {onset,deadline,result:'timely' as const,offset:frame-onset}
}

// Keep a second of context around both the scoring window and the learner's response.
export function clipReviewRange(clip: HazardClip, response: number | null, lastFrame: number) {
  const {onset,deadline}=clipTiming(clip,response)
  return {
    start: Math.max(0, Math.min(onset,response ?? onset)-HZ),
    end: Math.min(lastFrame, Math.max(deadline,response ?? deadline)+HZ),
  }
}
