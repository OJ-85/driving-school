import * as T from 'three'
import { nightRoad } from '../sim/night-road'
import { createSky } from './sky'
import { glowPoints, setNightGlow } from './night'

// The same coordinates place each light source and its housing along Koivukatu.
export const streetLamps = [-1, 1].flatMap(side => Array.from({length:4}, (_, i) =>
  ({ side, x:side*4.4, z:side*(10+i*24) })))

// Each profile's sky (B-84): `zenith` overhead, the haze colour at the horizon, cloud cover,
// how strongly the sun shows through and whether stars come out.
const profiles = {
  day:   { zenith:0x2c64b0, haze:0xc8deda, ambient:0xfffaf0, ground:0xa2afa2, fill:2, key:0xffe8c7, strength:2.1, clouds:0.38, sun:1, stars:0 },
  'low-sun': { zenith:0x4f78ad, haze:0xdec89e, ambient:0xf4d9b8, ground:0x958c85, fill:1.05, key:0xffcf8a, strength:2.4, clouds:0.22, sun:1.2, stars:0 },
  fog: { zenith:0xb3bbbb, haze:0xbfc6c5, ambient:0xe2e6e3, ground:0x9ca5a0, fill:1.55, key:0xe5e6db, strength:0.45, clouds:1, sun:0, stars:0 },
  snowfall: { zenith:0x9eabb7, haze:0xbac7d2, ambient:0xe3e9ee, ground:0xd9e4eb, fill:1.45, key:0xe4e9ec, strength:0.55, clouds:0.95, sun:0, stars:0 },
  rain:  { zenith:0x5f6f7a, haze:0x9caab1, ambient:0xd9e4ea, ground:0x85928f, fill:1.55, key:0xe1e7e8, strength:0.72, clouds:0.92, sun:0, stars:0 },
  dusk:  { zenith:0x2f3762, haze:0x9a7f8a, ambient:0xb5c2e8, ground:0x9996a3, fill:0.72, key:0xffc49c, strength:0.55, clouds:0.3, sun:0, stars:0.4 },
  night: { zenith:0x040915, haze:0x192740, ambient:0x9eb7ef, ground:0x647690, fill:0.22, key:0xa4bde0, strength:0.12, clouds:0.2, sun:0, stars:1 },
}
type TimeOfDay = keyof typeof profiles

export function createStreetLighting(scene: T.Scene, sun: T.DirectionalLight) {
  const fog = new T.FogExp2(0, 0.009)
  const sky = createSky(scene)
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
  lamps.add(glowPoints(streetLamps.map(({x,z}) => ({x, y:6.55, z, color:0xffd9a0})), 1.5))
  const beams: T.SpotLight[] = []
  for (const side of [-1,1]) {
    // A softer falloff than inverse-square spreads the beam down the road instead of
    // concentrating it in a bright pool just ahead of the bonnet.
    const beam = new T.SpotLight(0xfff0d7, 90, 49, 0.31, 0.62, 1.3)
    beam.position.set(side*0.65,0.72,-2.16)
    beam.target.position.set(side*1.35,-0.65,-30)
    beams.push(beam)
    headlights.add(beam,beam.target)
  }
  // The near field stays lit while the main beams reach farther down the rural road.
  const nearBeam = new T.SpotLight(0xfff0d7,40,24,0.65,0.9)
  nearBeam.position.set(0,0.72,-2.16)
  nearBeam.target.position.set(0,-0.5,-9)
  headlights.add(nearBeam,nearBeam.target)
  scene.add(ambient,lamps,headlights)
  let current: TimeOfDay | undefined
  const light = (time: TimeOfDay, pose: { x:number, z:number, heading:number }, ruralBeam?: boolean, longSight = false, driver = true) => {
    const reducedVisibility = time === 'fog' || time === 'snowfall'
    fog.density = reducedVisibility && driver ? (time === 'fog' ? 0.046 : 0.032) :
      longSight ? 0.0019 : time === 'rain' ? 0.018 : 0.009
    if (current !== time) {
      const p = profiles[time]
      sky.set({zenith:p.zenith, horizon:p.haze, clouds:p.clouds, sun:p.sun, stars:p.stars})
      fog.color.setHex(p.haze)
      ambient.color.setHex(p.ambient)
      ambient.groundColor.setHex(p.ground)
      ambient.intensity = p.fill
      sun.color.setHex(p.key)
      sun.intensity = p.strength
      headlights.visible = reducedVisibility || time === 'dusk' || time === 'night'
      setNightGlow(time === 'night' ? 1 : time === 'dusk' ? 0.6 : reducedVisibility ? 0.3 : 0)
      current = time
    }
    lamps.visible = !reducedVisibility && headlights.visible && ruralBeam === undefined
    nearBeam.visible = ruralBeam !== undefined
    if (headlights.visible) {
      for (const beam of beams) {
        beam.distance = ruralBeam ? nightRoad.triggers.highSight + 25 : 49
        // Twilight already provides fill light across the road and shoulders.
        beam.intensity = (ruralBeam ? 720 : 90) * (time === 'dusk' && ruralBeam !== undefined ? 0.18 : 1)
        beam.angle = ruralBeam ? 0.19 : 0.31
        // Low beam aims at the road about 30 m ahead instead of pooling just in front of the bonnet.
        beam.target.position.y = ruralBeam ? 0.65 : -0.45
      }
      headlights.position.set(pose.x,0,pose.z)
      headlights.rotation.y = -pose.heading
    }
  }
  return Object.assign(light, {sky})
}
