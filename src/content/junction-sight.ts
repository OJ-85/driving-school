type Obstacle={x:number,z:number,width:number,length:number}

// Intersect the driver's sight line to the left approach with a single obstruction at eye height.
// The straight approach fixes the eye offset and the target lies to the driver's left.
export function sightLine(carX:number, carZ:number, obstacle:Obstacle, leftApproach:{x:number,z:number}) {
  const eyeX = carX - 0.34, eyeZ = carZ - 0.45
  const dx = leftApproach.x - eyeX, dz = leftApproach.z - eyeZ
  const near = Math.max(0, (obstacle.x + obstacle.width / 2 - eyeX) / dx)
  const far = Math.min(1, (obstacle.x - obstacle.width / 2 - eyeX) / dx)
  const a = eyeZ + dz * near, b = eyeZ + dz * far
  const blocked=near <= far && Math.min(a,b) <= obstacle.z + obstacle.length / 2 && Math.max(a,b) >= obstacle.z - obstacle.length / 2
  // Clip the replay ray where it first meets either face of the obstacle.
  const edge=dz<0 ? obstacle.z+obstacle.length/2 : obstacle.z-obstacle.length/2
  const t=blocked ? Math.max(near,dz===0 ? 0 : (edge-eyeZ)/dz) : 1
  return {eyeX,eyeZ,x:eyeX+dx*t,z:eyeZ+dz*t,blocked}
}

// The two solid panels meet at the corner. Use the same dimensions for the
// street meshes and the visibility check, including the thin end faces.
export const stopFence=[
  {x:-6.9,z:13.4,width:.25,length:13.4,height:2.3},
  {x:-13.1,z:6.85,width:12.5,length:.25,height:2.3},
] as const

// A fixed point on the incoming lane keeps the check independent of the
// current traffic gap. The nearest hit on a leftward ray has the larger x.
const stopApproach={x:-20,z:1.8}
export function fenceSightLine(x:number,z:number) {
  const side=sightLine(x,z,stopFence[0],stopApproach)
  const front=sightLine(x,z,stopFence[1],stopApproach)
  return side.x>=front.x ? side : front
}
