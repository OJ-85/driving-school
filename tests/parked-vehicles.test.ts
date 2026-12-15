import {expect,it,vi} from 'vitest'
import {Box3,CubeCamera,Mesh,MeshBasicMaterial,PMREMGenerator,Scene,Texture,TextureLoader,WebGLRenderTarget,type WebGLRenderer} from 'three'
import {narrowRoad} from '../src/content/road-scenarios'
import {narrowStreetGround} from '../src/view/street'
import {carModel,paintMaterial} from '../src/view/vehicles'
import {createSky} from '../src/view/sky'

vi.mock('../src/view/surfaces',async importOriginal=>({
  ...await importOriginal<typeof import('../src/view/surfaces')>(),surfaceFor:()=>undefined,
}))

it('preserves the parked bodies and omits inactive lamps when merging Pihlajakatu scenery',()=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture())
  const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},strokeRect(){},fillText(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
  try {
    const lamp=new MeshBasicMaterial()
    const sample=carModel(0x407b9c,'sedan',lamp,lamp)
    const inactive=new Set([sample.brakes.material,sample.reverse.material,sample.left.material,sample.right.material])
    function parkedBodies() {
      const {scenery}=narrowStreetGround()
      const batches=scenery.children.filter(m=>m instanceof Mesh)
      expect(batches.some(m=>inactive.has(m.material))).toBe(false)
      const bodies=narrowRoad.parked.map(({x,z},i)=>{
        const paint=paintMaterial([0xa65e4e,0xdcd2ba,0x658071][i])
        const mesh=batches.find(m=>m.material===paint)!
        const box=new Box3().setFromObject(mesh)
        expect(box.min.x).toBeCloseTo(x-.9)
        expect(box.max.x).toBeCloseTo(x+.9)
        expect(box.min.z).toBeLessThan(z-2.2)
        expect(box.max.z).toBeGreaterThan(z+2.2)
        return box.max.y
      })
      batches.forEach(m=>m.geometry.dispose())
      return bodies
    }
    const heights=parkedBodies()
    expect(new Set(heights).size).toBeGreaterThan(1)
    expect(parkedBodies()).toEqual(heights)
  } finally {loader.mockRestore();vi.unstubAllGlobals()}
})

it('gives newly loaded paint the same sky as existing cars, including after a graphics change',()=>{
  const cube=vi.spyOn(CubeCamera.prototype,'update').mockImplementation(()=>{})
  const target=new WebGLRenderTarget(1,1)
  const bake=vi.spyOn(PMREMGenerator.prototype,'fromScene').mockReturnValue(target)
  const renderer={} as WebGLRenderer
  const sky=createSky(new Scene())
  try {
    const existing=paintMaterial(0xdf9a36)
    sky.update(renderer,false)
    const late=paintMaterial(0x456789)
    sky.update(renderer,false)
    expect(bake).toHaveBeenCalledTimes(1)
    expect(existing.envMap).toBe(target.texture)
    expect(late.envMap).toBe(existing.envMap)
    sky.update(renderer,true)
    expect(late.envMap).toBeNull()
    expect(paintMaterial(0x678912).envMap).toBeNull()
  } finally {
    sky.update(renderer,true)
    cube.mockRestore()
    bake.mockRestore()
  }
})
