import {expect,it,vi} from 'vitest'
import {Mesh,MeshBasicMaterial,Raycaster,Texture,TextureLoader,Vector3} from 'three'
import {freeDestinations,freeLanes,freeText} from '../src/content/free-driving'
import {driverEye} from '../src/sim/vehicle'
import {freeDrivingGround} from '../src/view/street'

// Keep the actual batched geometry and lettering. Skip only the procedural
// noise textures and loading external sign images in the headless renderer.
vi.mock('../src/view/surfaces',async importOriginal=>({
  ...await importOriginal<typeof import('../src/view/surfaces')>(),surfaceFor:()=>undefined,
}))

it('keeps both approaches to every Koivula landmark open with its name facing the driver',()=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture())
  const labels=new Map<unknown,string>()
  vi.stubGlobal('document',{createElement:()=>{
    const canvas={getContext:()=>({fillRect(){},strokeRect(){},fillText(text:string){labels.set(canvas,text)}})}
    return canvas
  }})
  try {
    const ground=freeDrivingGround()
    ground.updateMatrixWorld(true)
    const meshes=ground.children as Mesh[]
    expect(meshes.filter(m=>m.geometry.hasAttribute('color'))).toHaveLength(2)
    for(const [i,destination] of freeDestinations.entries()) {
      if(!i) continue
      const label=freeText.fi.places[i].toUpperCase()
      const board=meshes.find(m=>m.material instanceof MeshBasicMaterial && labels.get(m.material.map?.image)===label)!
      expect(board,label).toBeDefined()
      const positions=board.geometry.attributes.position
      const vertex=(n:number)=>new Vector3().fromBufferAttribute(positions,n)
      // PlaneGeometry's first triangle goes from upper left to lower left to upper right.
      const down=vertex(1).sub(vertex(0)),right=vertex(2).sub(vertex(0))
      const approaches=freeLanes.filter(lane=>lane.to.id===destination)
      expect(approaches).toHaveLength(2)
      for(const {dx,dz,end} of approaches) {
        for(const distance of [16,24,32]) {
          const eye=driverEye({x:end.x-distance*dx,z:end.z-distance*dz,heading:Math.atan2(dx,-dz)})
          const origin=new Vector3(eye.x,1.38,eye.z)
          for(const u of [.15,.5,.85]) {
            const target=vertex(0).addScaledVector(right,u).addScaledVector(down,.47)
            const ray=new Raycaster(origin,target.sub(origin).normalize())
            expect(ray.intersectObjects(meshes)[0]?.object===board,label+' at '+distance+' m').toBe(true)
          }
        }
        for(const d of [0,5,10,20]) {
          const ray=new Raycaster(new Vector3(end.x-d*dx,15,end.z-d*dz),new Vector3(0,-1,0))
          expect(ray.intersectObjects(meshes)[0].point.y).toBeCloseTo(0,1)
        }
      }
    }
    meshes.forEach(m=>m.geometry.dispose())
  } finally {loader.mockRestore();vi.unstubAllGlobals()}
})
