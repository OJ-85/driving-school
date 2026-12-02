import * as T from 'three'

// The same coordinates place each light source and its housing along Koivukatu.
export const streetLamps = [-1, 1].flatMap(side => Array.from({length:4}, (_, i) =>
  ({ side, x:side*4.4, z:side*(10+i*24) })))

const profiles = {
  day:   { sky:0xbdd9df, haze:0xc8deda, ambient:0xfffaf0, ground:0xa2afa2, fill:2, key:0xffe8c7, strength:2.1 },
  dusk:  { sky:0x746e88, haze:0x817789, ambient:0xb5c2e8, ground:0x9996a3, fill:0.72, key:0xffc49c, strength:0.55 },
  night: { sky:0x111c32, haze:0x192740, ambient:0x9eb7ef, ground:0x647690, fill:0.22, key:0xa4bde0, strength:0.12 },
}
type TimeOfDay = keyof typeof profiles

export function createStreetLighting(scene: T.Scene, sun: T.DirectionalLight) {
  const sky = new T.Color(), fog = new T.FogExp2(0, 0.009)
  scene.background = sky
  scene.fog = fog
  const ambient = new T.HemisphereLight()
  const lamps = new T.Group(), headlights = new T.Group()
  const lens = new T.BoxGeometry(0.65, 0.06, 0.29)
  const glow = new T.MeshBasicMaterial({color:0xffe3a8})
  for (const {x,z} of streetLamps) {
    const bulb = new T.Mesh(lens,glow)
    bulb.position.set(x,6.68,z)
    lamps.add(bulb)
    // Only the four nearest lamps reach the player's crossing approach.
    if (z >= -10 && z <= 58) {
      const lamp = new T.PointLight(0xffda9f, 160, 30)
      lamp.position.copy(bulb.position)
      lamps.add(lamp)
    }
  }
  for (const side of [-1,1]) {
    const beam = new T.SpotLight(0xfff0d7, 450, 49, 0.31, 0.62)
    beam.position.set(side*0.65,0.72,-2.16)
    beam.target.position.set(side*1.35,-0.65,-22)
    headlights.add(beam,beam.target)
  }
  scene.add(ambient,lamps,headlights)
  let current: TimeOfDay | undefined
  return (time: TimeOfDay, pose: { x:number, z:number, heading:number }) => {
    if (current !== time) {
      const p = profiles[time]
      sky.setHex(p.sky)
      fog.color.setHex(p.haze)
      ambient.color.setHex(p.ambient)
      ambient.groundColor.setHex(p.ground)
      ambient.intensity = p.fill
      sun.color.setHex(p.key)
      sun.intensity = p.strength
      lamps.visible = headlights.visible = time !== 'day'
      current = time
    }
    if (headlights.visible) {
      headlights.position.set(pose.x,0,pose.z)
      headlights.rotation.y = -pose.heading
    }
  }
}
