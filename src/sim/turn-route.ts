import { bodyPoint, type Pose } from './vehicle'

// Both turns approach from the south. The eastbound exit has positive z and the westbound exit negative z.
export function insideTurnRoute(pose: Pose, direction: -1 | 1, startZ: number) {
  for (const x of [-0.9, 0.9]) for (const z of [-2.2, 2.2]) {
    const p = bodyPoint(pose, x, z)
    if (p.z > 4.1 && (p.x < 0 || p.x > 4.1)) return false
    const exitX = direction * p.x, exitZ = direction * p.z
    if (exitX > 4.1 && (exitZ < 0 || exitZ > 4.1)) return false
    if (exitX < -4.1 || p.z < -4.1 || p.z > startZ + 8) return false
  }
  return true
}
