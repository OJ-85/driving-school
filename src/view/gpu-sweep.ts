import type * as T from 'three'

/**
 * Frees GPU buffers of scene groups that have stayed hidden for a while. Each world keeps its
 * scenery cached and hidden after use, so GPU memory otherwise only grows. Only geometry
 * buffers are released and the CPU-side data stays, so three.js uploads a group again by
 * itself if it is shown later. Geometry that a visible group shares is never released.
 */
export function createGpuSweep(scene: T.Scene, every = 600, idleFrames = 3600) {
  const lastSeen = new WeakMap<T.Object3D, number>()
  const released = new WeakSet<T.Object3D>()
  let frame = 0
  const geometryOf = (item: T.Object3D) => (item as T.Object3D & { geometry?: T.BufferGeometry }).geometry
  return function sweep() {
    frame++
    for (const child of scene.children) if (child.visible) { lastSeen.set(child, frame); released.delete(child) }
    if (frame % every) return 0
    const live = new Set<T.BufferGeometry>()
    for (const child of scene.children) if (child.visible) child.traverse(item => { const shape = geometryOf(item); if (shape) live.add(shape) })
    let freed = 0
    for (const child of scene.children) {
      if (child.visible || released.has(child) || frame - (lastSeen.get(child) ?? 0) < idleFrames) continue
      child.traverse(item => {
        const shape = geometryOf(item)
        if (shape && !live.has(shape)) { shape.dispose(); freed++ }
      })
      released.add(child)
    }
    return freed
  }
}
