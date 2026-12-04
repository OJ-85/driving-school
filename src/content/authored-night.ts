import nightRoad from './night-road.json'

type NightTemplate = keyof typeof nightRoad.scenarios
interface NightDraft {
  formatVersion: 1
  kind: 'night-road'
  title: string
  brief: string
  carKmh: number
}

export type AuthoredNight = NightDraft & (
  {template:'meeting', oncomingDistanceM:number, oncomingKmh:number, walkerDistanceM:number, walkerSpeed:number} |
  {template:Exclude<NightTemplate,'meeting'>, animalDistanceM:number, animalSpeed:number, triggerDistanceM:number}
)

const nightEncounterLength = nightRoad.spawn.z - nightRoad.triggers.finishZ
export const nightFieldLimits = {
  oncomingDistanceM:[10,250], oncomingKmh:[15,nightRoad.map.limit],
  walkerDistanceM:[5,nightEncounterLength], animalDistanceM:[5,nightEncounterLength],
  animalSpeed:[0.1,10], triggerDistanceM:[1,nightRoad.triggers.highSight],
} as const

export function nightDraft(template: NightTemplate): AuthoredNight {
  const {title,brief} = nightRoad.scenarios[template]
  const common = {formatVersion:1,kind:'night-road',title,brief,carKmh:nightRoad.spawn.speed*3.6} as const
  if (template==='meeting') {
    const {oncoming,walker} = nightRoad.traffic
    return {...common,template,oncomingDistanceM:nightRoad.spawn.z-oncoming.z,oncomingKmh:oncoming.speed*3.6,
      walkerDistanceM:nightRoad.spawn.z-walker.z,walkerSpeed:walker.speed}
  }
  const animal = nightRoad.scenarios[template].animal
  return {...common,template,animalDistanceM:nightRoad.spawn.z-animal.z,animalSpeed:animal.speed,triggerDistanceM:animal.triggerDistance}
}
