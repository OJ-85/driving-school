import catalog from '../content/hazard-clips.json'
import { reconstruct, supportedReplayVersion, type Recording } from '../sim/replay'
import { checkedInput } from '../sim/drive-input'

export type HazardClip = typeof catalog[number]
export const hazardClips = catalog
export const clipPassKey = (clip: HazardClip) => 'riskiklippi/' + clip.id

// Cue points are authored on the source drive's 60 Hz clock, including any trimmed lead-in.
export function clipFrames(clip: HazardClip) {
  if (!supportedReplayVersion(clip.version)) throw Error('Tuntematon klippiversio.')
  const record: Recording = {version:clip.version,scenarioId:clip.scenarioId,seed:clip.seed,inputs:[]}
  for (const {ticks,...controls} of clip.runs) {
    if (!Number.isSafeInteger(ticks) || ticks < 1) throw Error('Virheellinen klipin kesto.')
    const input = checkedInput(controls, 'Riskiklipin '+clip.id+' jakso', true)
    for (let i=0; i<ticks; i++) record.inputs.push(input)
  }
  const frames = reconstruct(record)
  if (![clip.start,clip.onset,clip.deadline].every(Number.isSafeInteger) ||
    !(0 <= clip.start && clip.start < clip.onset && clip.onset <= clip.deadline && clip.deadline < record.inputs.length) ||
    frames.at(-1)!.tick !== record.inputs.length) throw Error('Klipin havaintoikkuna tai kesto on virheellinen.')
  return frames.slice(clip.start)
}

export function clipResult(clip: HazardClip, frame: number | null) {
  if (frame === null) return 'missed'
  const tick = frame + clip.start
  return tick < clip.onset ? 'early' : tick > clip.deadline ? 'late' : 'timely'
}
