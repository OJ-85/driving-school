import junctionFile from './junctions.json'
import {sightLine} from './junction-sight'

export type WinterJunction = typeof junctionFile.scenarios.winterYield.winter

export function junctionWinter(junction: keyof typeof junctionFile.scenarios) {
  const definition = junctionFile.scenarios[junction]
  return 'winter' in definition ? definition.winter : undefined
}

export function leftSightLine(carX:number, carZ:number, {bank,leftApproach}:WinterJunction) {
  return sightLine(carX,carZ,bank,leftApproach)
}

export function leftViewBlocked(carX:number, carZ:number, winter:WinterJunction) {
  return leftSightLine(carX,carZ,winter).blocked
}
