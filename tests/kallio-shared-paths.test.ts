import { expect, it, vi } from 'vitest'
import { Mesh, MeshStandardMaterial, Raycaster, Texture, TextureLoader, Vector3 } from 'three'
import { kallioGround } from '../src/view/street'
import { debugNetwork } from '../src/view/debug-network'
import { startKallio } from '../src/sim/kallio'
import { defaultKallioRoute } from '../src/content/kallio-route-drive'
import { kallioSharedPaths } from '../src/content/kallio-shared-paths'

it('clips the northern path and shows both branches beneath the streets in the technical view',()=>{
  expect(kallioSharedPaths).toHaveLength(2)
  const [main,branch]=kallioSharedPaths
  expect(main.points[0][1]).toBeCloseTo(-100.075,8)
  expect(main.points.some(p=>p[1]<-100.075)).toBe(false)
  expect(main.points).toContainEqual(branch.points[0])
  for (const route of [undefined,defaultKallioRoute]) {
    const shapes=debugNetwork(startKallio(route))
    expect(shapes.slice(0,2)).toEqual(kallioSharedPaths.map(p=>({kind:'cycleway',width:3,
      points:p.points.map(([x,z])=>({x,z}))})))
    expect(shapes[2].kind).toBe('road')
  }
})

it.each([false,true])('shows asphalt on the shared path and road surfacing over its crossing (planned %s)',planned=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture())
  try {
    const scenery=kallioGround(planned)
    const surface=(x:number,z:number)=>{
      const ray=new Raycaster(new Vector3(x,100,z),new Vector3(0,-1,0))
      const first=ray.intersectObjects(scenery.children)[0].object as Mesh
      return (first.material as MeshStandardMaterial).color.getHex()
    }
    expect(surface(-8.69,-58.08)).toBe(0x78766c)
    expect(surface(6.92,-6.05)).toBe(0x78766c)
    expect(surface(25.56,18.27)).toBe(0x535756)
    scenery.traverse(obj=>{if (obj instanceof Mesh) obj.geometry.dispose()})
  } finally { loader.mockRestore() }
})
