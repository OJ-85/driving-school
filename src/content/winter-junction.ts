import junctionFile from './junctions.json'

export type WinterJunction = typeof junctionFile.scenarios.winterYield.winter

export function junctionWinter(junction: keyof typeof junctionFile.scenarios) {
  const definition = junctionFile.scenarios[junction]
  return 'winter' in definition ? definition.winter : undefined
}

// Intersect the driver's sight line to the left approach with the bank at eye height.
// The straight approach fixes the eye offset and the target lies to the driver's left.
export function leftSightLine(carX: number, carZ: number, { bank, leftApproach }: WinterJunction) {
  const eyeX = carX - 0.34, eyeZ = carZ - 0.45
  const dx = leftApproach.x - eyeX, dz = leftApproach.z - eyeZ
  const near = Math.max(0, (bank.x + bank.width / 2 - eyeX) / dx)
  const far = Math.min(1, (bank.x - bank.width / 2 - eyeX) / dx)
  const a = eyeZ + dz * near, b = eyeZ + dz * far
  const blocked=near <= far && Math.min(a,b) <= bank.z + bank.length / 2 && Math.max(a,b) >= bank.z - bank.length / 2
  // Clip the replay ray where it first meets either face of the bank.
  const edge=dz<0 ? bank.z+bank.length/2 : bank.z-bank.length/2
  const t=blocked ? Math.max(near,dz===0 ? 0 : (edge-eyeZ)/dz) : 1
  return {eyeX,eyeZ,x:eyeX+dx*t,z:eyeZ+dz*t,blocked}
}

export function leftViewBlocked(carX:number, carZ:number, winter:WinterJunction) {
  return leftSightLine(carX,carZ,winter).blocked
}
