import * as T from 'three'

/**
 * A low, uneven treeline ring that follows the car on open roads. It hides the edge of the
 * ground plane, and fog fades it into the haze like a distant forest.
 */
export function createHorizon(scene: T.Scene) {
  const radius = 640, segments = 200
  const geometry = new T.CylinderGeometry(radius, radius, 1, segments, 1, true)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const angle = Math.atan2(position.getZ(i), position.getX(i))
    // Deterministic bumps of a few sizes read as tree crowns at this distance.
    const crowns = 24 + 5 * Math.sin(angle * 37) + 3 * Math.sin(angle * 91 + 1.3) + 4 * Math.sin(angle * 7 + 0.4)
    position.setY(i, position.getY(i) > 0 ? crowns : -3)
  }
  geometry.computeVertexNormals()
  const material = new T.MeshLambertMaterial({ color: 0x3f5d43, side: T.BackSide })
  const ring = new T.Mesh(geometry, material)
  ring.frustumCulled = false
  ring.visible = false
  ring.renderOrder = -1
  scene.add(ring)
  return (visible: boolean, x: number, z: number) => {
    ring.visible = visible
    if (visible) ring.position.set(x, 0, z)
  }
}
