import * as T from 'three'
import type { FogLights, Pose } from '../sim/vehicle'

export function createFogLights(scene: T.Scene) {
  const mount = new T.Group(), front = new T.Group(), rear = new T.Group()
  const frontLenses = new T.Group()
  const whiteLens = new T.MeshBasicMaterial({color:0xfff6d5})
  for (const side of [-1,1]) {
    const lens = new T.Mesh(new T.BoxGeometry(0.26,0.12,0.06), whiteLens)
    lens.position.set(side*0.68,0.49,-2.22)
    frontLenses.add(lens)
    const beam = new T.SpotLight(0xfff3cf,185,21,0.70,0.78)
    beam.position.copy(lens.position)
    beam.target.position.set(side*3,-0.25,-11)
    front.add(beam,beam.target)
  }
  front.add(frontLenses)
  const rearLens = new T.Mesh(new T.BoxGeometry(0.21,0.13,0.08),new T.MeshBasicMaterial({color:0xff1822}))
  rearLens.position.set(-0.57,0.56,2.22)
  const redGlow = new T.PointLight(0xff1922,11,4)
  redGlow.position.copy(rearLens.position)
  redGlow.position.z += 0.1
  rear.add(rearLens,redGlow)
  mount.add(front,rear)
  scene.add(mount)
  return (pose: Pose & FogLights, exterior: boolean) => {
    front.visible = !!pose.frontFog
    rear.visible = !!pose.rearFog
    frontLenses.visible = rearLens.visible = exterior
    mount.position.set(pose.x,0,pose.z)
    mount.rotation.y = -pose.heading
  }
}
