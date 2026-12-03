import { junctionNetwork, steeredFiles, turnRoads } from './road-scenarios'
import type { Light } from '../sim/traffic-lights'

const right = turnRoads['cycle-turn']
const left = turnRoads['left-turn']
export const turnCarLength = 4.4
export const turnLimits = {
  riderDistance: right.approach.from.z - right.southEdge,
  oncomingDistance: left.center.z - left.oncoming.from.z,
  nearestOncoming: junctionNetwork.lineZ - left.center.z + turnCarLength / 2,
  oncomingKmh: left.oncoming.street.limit,
}
export const arrowStartSeconds: Record<Light, number> = {
  red:steeredFiles['left-turn'].scenarios.protected.signalOffsetSeconds, 'red-amber':13, green:14, amber:22,
}

interface TurnDraft {
  formatVersion: 1
  title: string
  brief: string
  carKmh: number
}
export interface AuthoredCycleTurn extends TurnDraft {
  kind: 'cycle-turn'
  template: keyof typeof steeredFiles['cycle-turn']['scenarios']
  riderKmh: number
  riderDistanceM: number
}
export interface AuthoredLeftTurn extends TurnDraft {
  kind: 'left-turn'
  template: keyof typeof steeredFiles['left-turn']['scenarios']
  firstKmh: number
  secondKmh: number
  firstDistanceM: number
  oncomingGapM: number
  initialArrow?: Light
}
const kmh = (speed: number) => Math.round(speed * 360) / 100
const metres = (distance: number) => Math.round(distance * 100) / 100

export function cycleTurnDraft(template: AuthoredCycleTurn['template']): AuthoredCycleTurn {
  const file = steeredFiles['cycle-turn']
  const {title,brief,traffic:[rider]} = file.scenarios[template]
  return {formatVersion:1,kind:'cycle-turn',template,title,brief,carKmh:kmh(file.spawn.speed),
    riderKmh:kmh(rider.speed),riderDistanceM:metres(rider.z - right.southEdge)}
}
export function leftTurnDraft(template: AuthoredLeftTurn['template']): AuthoredLeftTurn {
  const file = steeredFiles['left-turn']
  const {title,brief,traffic:[first,second]} = file.scenarios[template]
  return {formatVersion:1,kind:'left-turn',template,title,brief,carKmh:kmh(file.spawn.speed),
    firstKmh:kmh(first.speed),secondKmh:kmh(second.speed),firstDistanceM:left.center.z-first.z,
    oncomingGapM:metres(first.z-second.z-turnCarLength), ...(template === 'protected' && {initialArrow:'red'})}
}

export function authoredRiderVariant(draft: AuthoredCycleTurn) {
  const variant = steeredFiles['cycle-turn'].scenarios[draft.template]
  const rider = {...variant.traffic[0], z:right.southEdge + draft.riderDistanceM, speed:draft.riderKmh / 3.6,
    spawnSpread:0, speedSpread:0}
  return {...variant,traffic:[rider]}
}
export function authoredOncomingVariant(draft: AuthoredLeftTurn) {
  const variant = steeredFiles['left-turn'].scenarios[draft.template]
  const z = left.center.z - draft.firstDistanceM
  const traffic = [
    {...variant.traffic[0],z,speed:draft.firstKmh / 3.6,spawnSpread:0},
    {...variant.traffic[1],z:z-turnCarLength-draft.oncomingGapM,speed:draft.secondKmh / 3.6,spawnSpread:0},
  ]
  return {...variant,traffic,...(draft.initialArrow && {signalOffsetSeconds:arrowStartSeconds[draft.initialArrow]})}
}
