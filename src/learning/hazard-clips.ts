import catalog from '../content/hazard-clips.json'
import { reconstruct, supportedReplayVersion, type Recording } from '../sim/replay'
import { isCheck } from '../sim/observation'
import { neutral, type Input } from '../sim/vehicle'

export type HazardClip = typeof catalog[number]
export const hazardClips = catalog
export const clipPassKey = (clip: HazardClip) => 'riskiklippi/' + clip.id

// Cue points are authored on the source drive's 60 Hz clock, including any trimmed lead-in.
export function clipFrames(clip: HazardClip) {
  if (!supportedReplayVersion(clip.version)) throw Error('Tuntematon klippiversio.')
  const record: Recording = {version:clip.version,scenarioId:clip.scenarioId,seed:clip.seed,inputs:[]}
  for (const {ticks,...controls} of clip.runs) {
    const look = 'look' in controls ? controls.look : 0
    if (look !== 0 && look !== 1 && look !== -1 || !Number.isSafeInteger(ticks) || ticks < 1) throw Error('Virheellinen klipin syöte.')
    const signal = 'signal' in controls ? controls.signal : undefined
    if (signal !== undefined && signal !== 'left' && signal !== 'right' && signal !== 'off') throw Error('Virheellinen klipin suuntamerkki.')
    const attention = 'attention' in controls ? controls.attention : undefined
    if (attention !== undefined && attention !== 'defer' && attention !== 'engage' && attention !== 'return') throw Error('Virheellinen klipin huomiovalinta.')
    const gear = 'selectGear' in controls ? controls.selectGear : undefined
    if (gear !== undefined && gear !== 'P' && gear !== 'R' && gear !== 'N' && gear !== 'D') throw Error('Virheellinen klipin vaihde.')
    const check = 'check' in controls ? controls.check : undefined
    if (check !== undefined && !isCheck(check)) throw Error('Virheellinen klipin havaintosuunta.')
    const input: Input = {...neutral,...controls,look,signal,attention,selectGear:gear,check}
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
