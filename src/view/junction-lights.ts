import * as T from 'three'
import type { Light } from '../sim/traffic-lights'

// The arrow is cut out of the lit green lens. Red and yellow carry its dark outline.
function leftArrow(outline: boolean) {
  const vertices = [[-0.125,0],[-0.015,0.105],[-0.015,0.04],[0.12,0.04],[0.12,-0.04],[-0.015,-0.04],[-0.015,-0.105]]
  const path = (scale: number) => vertices.map(([x,y]) => new T.Vector2(x*scale,y*scale))
  const shape = new T.Shape(path(1))
  if (outline) shape.holes.push(new T.Path(path(0.7).reverse()))
  return new T.ShapeGeometry(shape)
}

export function signalJunction(laneWidth: number, lineZ: number, protectedLeft = false) {
  const group = new T.Group()
  const colors = [0xff3529, 0xffc526, 0x24ee83]
  const lenses = () => colors.map(() => new T.MeshBasicMaterial())
  const player = lenses(), cross = lenses(), oncoming = protectedLeft ? lenses() : player
  const dark = new T.MeshBasicMaterial({color:0x182529})
  const arrow = protectedLeft ? {outline:leftArrow(true), face:leftArrow(false)} : undefined
  const housing = new T.MeshStandardMaterial({ color:0x182529 })
  const steel = new T.MeshStandardMaterial({ color:0x778588 })
  const white = new T.MeshBasicMaterial({ color:0xf6f5eb })
  const post = new T.CylinderGeometry(0.06, 0.07, 3.1, 10)
  const caseShape = new T.BoxGeometry(0.44, 1.16, 0.28)
  const lens = new T.CircleGeometry(0.147, 20)
  const line = new T.BoxGeometry(laneWidth - 0.1, 0.012, 0.4)
  for (let arm = 0; arm < 4; arm++) {
    const approach = new T.Group()
    approach.rotation.y = arm * Math.PI / 2
    group.add(approach)
    const marking = new T.Mesh(line, white)
    marking.position.set(laneWidth / 2, 0.035, lineZ - 0.2)
    approach.add(marking)
    const pole = new T.Mesh(post, steel)
    pole.position.set(laneWidth + 0.55, 1.55, lineZ - 0.4)
    approach.add(pole)
    const body = new T.Mesh(caseShape, housing)
    body.position.set(pole.position.x, 3.22, pole.position.z)
    approach.add(body)
    // The opposite pole also carries a repeater visible from the stop line.
    for (const facing of [1, -1]) {
      const direction = facing === 1 ? arm : (arm + 2) % 4
      const lamps = direction === 0 ? player : direction === 2 ? oncoming : cross
      lamps.forEach((material, i) => {
        const directional = direction === 0 && arrow
        const lamp = new T.Mesh(lens, directional && i === 2 ? dark : material)
        if (directional) {
          const symbol = new T.Mesh(i === 2 ? directional.face : directional.outline, i === 2 ? material : dark)
          symbol.position.z = 0.003
          lamp.add(symbol)
        }
        lamp.position.set(0, (1-i) * 0.35, facing * 0.145)
        lamp.rotation.y = facing === 1 ? 0 : Math.PI
        body.add(lamp)
      })
    }
  }
  function display(lamps: T.MeshBasicMaterial[], light: Light) {
    const on = [light === 'red' || light === 'red-amber', light === 'amber' || light === 'red-amber', light === 'green']
    lamps.forEach((material,i) => material.color.setHex(on[i] ? colors[i] : 0x263031))
  }
  return { group, update(lights: {player:Light, cross:Light, oncoming?:Light}) {
    if (lights.oncoming) display(oncoming, lights.oncoming)
    display(player, lights.player)
    display(cross, lights.cross)
  } }
}
