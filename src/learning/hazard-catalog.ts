import catalog from '../content/hazard-clips.json' with { type: 'json' }

export type HazardClip = typeof catalog[number]
export const hazardClips = catalog
export const clipPassKey = (clip: HazardClip) => 'riskiklippi/' + clip.id
export const clipCompletionKeys = new Set(hazardClips.map(clipPassKey))
