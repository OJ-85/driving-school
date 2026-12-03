import * as T from 'three'
import type { Light } from '../sim/traffic-lights'

export function signalJunction(laneWidth: number, lineZ: number) {
  const group = new T.Group()
  const colors = [0xff3529, 0xffc526, 0x24ee83]
  const lenses = () => colors.map(() => new T.MeshBasicMaterial())
  const player = lenses(), cross = lenses()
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
      const lamps = arm % 2 === 0 ? player : cross
      lamps.forEach((material, i) => {
        const lamp = new T.Mesh(lens, material)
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
  return { group, update(lights: {player:Light, cross:Light}) {
    display(player, lights.player)
    display(cross, lights.cross)
  } }
}
