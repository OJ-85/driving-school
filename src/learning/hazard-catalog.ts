import catalog from '../content/hazard-clips.json' with { type: 'json' }

export type HazardClip = typeof catalog[number]
export const hazardClips = catalog
export const clipPassKey = (clip: HazardClip) => 'riskiklippi/' + clip.id
export const clipCompletionKeys = new Set(hazardClips.map(clipPassKey))

export function hazardProgress(passed:ReadonlySet<string>, practiceId?:string) {
  const unfinished = hazardClips.filter(clip => !passed.has(clipPassKey(clip)))
  const matched = unfinished.find(clip => clip.scenarioId === practiceId)
  return {completed:hazardClips.length-unfinished.length, total:hazardClips.length,
    suggested:matched ?? unfinished.at(0), matchesPractice:!!matched}
}

export function nextUnfinishedClip(passed:ReadonlySet<string>, current:HazardClip) {
  const index = hazardClips.findIndex(clip => clip.id === current.id)
  for (let step=1;step<hazardClips.length;step++) {
    const clip = hazardClips[(index+step)%hazardClips.length]
    if (!passed.has(clipPassKey(clip))) return clip
  }
}
