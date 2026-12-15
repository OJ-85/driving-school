import { axlePositions } from '../sim/vehicle'
import { brakingSurfaces } from './braking-surfaces'

// The patch coordinates are shared by the road mesh, tyres and replay markers.
// Full-braking values are exercise parameters, in m/s².
export const seasonalPatches = {
  slush: {startZ:38, endZ:20, deceleration:3.3, label:'Sohjo', conditions:'Kevät · sohjo ja märkä asfaltti'},
  leaves: {startZ:35, endZ:22, deceleration:2.7, label:'Märät lehdet', conditions:'Syksy · hämärä ja märät lehdet'},
} as const
export type SeasonalSurface = keyof typeof seasonalPatches

export function axleOnPatch(season:SeasonalSurface, axleZ:number) {
  const {startZ,endZ} = seasonalPatches[season]
  return axleZ <= startZ && axleZ >= endZ
}

export function axlesOnPatch(season:SeasonalSurface, z:number) {
  return axlePositions.filter(offset => axleOnPatch(season,z + offset)).length
}

export function seasonalDeceleration(season:SeasonalSurface, z:number) {
  const fraction = axlesOnPatch(season,z) / axlePositions.length
  const wet = brakingSurfaces.wet.deceleration
  return wet + fraction * (seasonalPatches[season].deceleration - wet)
}
