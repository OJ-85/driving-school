import * as T from 'three'
import { nightRoad, type Species, type Wildlife } from '../sim/night-road'
import { HZ } from '../sim/vehicle'

export function wildlifeModel(species: Species) {
  const group = new T.Group(), body = new T.Group()
  group.add(body)
  const moose = species === 'moose', reindeer = species === 'reindeer'
  const coat = moose ? 0x594637 : reindeer ? 0x84796b : 0xa2643b
  const neck = reindeer ? 0xc5b7a3 : coat
  const horn = 0xb6a284
  const oval = new T.SphereGeometry(1,10,7)
  function part(parent: T.Group, color: number, x:number,y:number,z:number, rx:number,ry:number,rz:number, tilt=0) {
    const mesh = new T.Mesh(oval,new T.MeshStandardMaterial({color,flatShading:true}))
    mesh.position.set(x,y,z)
    mesh.scale.set(rx,ry,rz)
    mesh.rotation.z = tilt
    parent.add(mesh)
    return mesh
  }
  // Body coordinates face +X. Scale the whole silhouette to the species' collision length.
  const leg = moose ? 1.10 : reindeer ? 0.67 : 0.85
  part(body,coat,-0.13,leg+0.27,0,0.82,moose ? 0.48 : 0.36,0.31)
  part(body,neck,0.46,leg+0.54,0,0.27,0.49,0.24,-0.45)
  part(body,coat,0.80,leg+0.89,0,0.30,0.18,0.17)
  part(body,coat,1.02,leg+0.81,0,moose ? 0.24 : 0.16,moose ? 0.17 : 0.10,0.14)
  part(body,moose ? coat : 0xe7d7bb,-0.90,leg+0.26,0,0.11,0.20,0.095,-0.37)
  if (moose) {
    part(body,coat,0.14,leg+0.57,0,0.42,0.22,0.27)
    part(body,coat,0.78,leg+0.60,0,0.09,0.22,0.09)
  }
  const legs: {hip:T.Group,phase:number}[] = []
  for (const side of [-1,1]) {
    part(body,coat,0.64,leg+1.06,side*0.17,0.16,0.07,0.075,0.42)
    part(body,0x231e19,0.89,leg+0.94,side*0.149,0.032,0.033,0.018)
    // Tapered lines form antler beams, with broad palms on the moose.
    const beam = (a:number[],b:number[],radius:number) => {
      const start = new T.Vector3(a[0],leg+a[1],side*a[2])
      const end = new T.Vector3(b[0],leg+b[1],side*b[2])
      const delta = end.clone().sub(start)
      const twig = new T.Mesh(new T.CylinderGeometry(radius*0.48,radius,delta.length(),5),new T.MeshStandardMaterial({color:horn}))
      twig.position.copy(start).lerp(end,0.5)
      twig.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
      body.add(twig)
    }
    const span = moose ? 0.60 : reindeer ? 0.43 : 0.30
    beam([0.75,1,0.10],[0.55,1.27,span],0.045)
    beam([0.55,1.27,span],[0.31,1.51,span+0.08],0.039)
    if (moose) part(body,horn,0.48,leg+1.31,side*span,0.21,0.12,0.07,-0.34)
    for (const offset of [0,0.16]) beam([0.58-offset,1.27+offset,span],[0.65-offset,1.50+offset,span+0.08],0.028)
    if (reindeer) beam([0.72,1.05,0.14],[0.99,1.29,0.20],0.035)
    for (const along of [-1,1]) {
      const hip = new T.Group()
      hip.position.set(along*0.50-0.10,leg+0.12,side*0.17)
      body.add(hip)
      part(hip,coat,0,-leg*0.21,0,0.10,leg*0.33,0.085)
      part(hip,0x534a40,0,-leg*0.69,0,0.06,leg*0.36,0.052)
      part(hip,0x322c27,0.025,-leg-0.065,0,0.078,0.055,0.060)
      legs.push({hip,phase:along*side})
    }
  }
  const path = nightRoad.scenarios[species].animal
  group.scale.setScalar(path.halfLength/(moose ? 1.15 : 1.06))
  group.rotation.y = path.endX < path.x ? Math.PI : 0
  return {group,update(animal:Wildlife,tick:number) {
    group.position.set(animal.x,0,animal.z)
    const stride = animal.startedAt !== null && Math.abs(animal.x-path.endX)>0.001
      ? Math.sin((tick-animal.startedAt+1)/HZ*(animal.authoredMotion?.speed ?? path.speed)*5) : 0
    body.position.y = Math.abs(stride)*(species === 'deer' ? 0.09 : 0.025)
    for (const {hip,phase} of legs) hip.rotation.z = phase*stride*0.32
  }}
}
