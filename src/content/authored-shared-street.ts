import street from './shared-street.json'

type StreetTemplate = keyof typeof street.scenarios

export interface AuthoredSharedStreet {
  formatVersion: 1
  kind: 'shared-street'
  template: StreetTemplate
  title: string
  brief: string
  carKmh: number
  streetUserKmh: number
  distancePastSignM: number
}

export function streetUserLimits(template: StreetTemplate) {
  // Start the cyclist before the bollards and keep the pedestrian crossing inside the signed street.
  const cycle = template === 'cycle'
  const endZ = cycle ? street.triggers.cycleSlowZ : street.map.exitZ
  return { minKmh:cycle ? 5 : 2, maxKmh:cycle ? street.map.approachLimit : 8,
    maxDistanceM:street.map.entryZ - endZ - 1 }
}

export function sharedStreetDraft(template: StreetTemplate): AuthoredSharedStreet {
  const {title, brief, traffic:[actor]} = street.scenarios[template]
  return {formatVersion:1, kind:'shared-street', template, title, brief,
    carKmh:Math.round(street.spawn.speed * 360) / 100, streetUserKmh:Math.round(actor.speed * 360) / 100,
    distancePastSignM:street.map.entryZ - actor.z}
}

export function authoredStreetVariant(draft: AuthoredSharedStreet) {
  const variant = street.scenarios[draft.template]
  const actor = {...variant.traffic[0], z:street.map.entryZ - draft.distancePastSignM,
    speed:draft.streetUserKmh / 3.6, speedSpread:0}
  return {...variant, traffic:[actor]}
}
