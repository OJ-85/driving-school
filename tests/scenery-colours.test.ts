import {expect,it,vi} from 'vitest'
import {type BufferGeometry,Color,Mesh,MeshStandardMaterial,Texture,TextureLoader} from 'three'
import {narrowStreetGround} from '../src/view/street'

vi.mock('../src/view/surfaces',async importOriginal=>({
  ...await importOriginal<typeof import('../src/view/surfaces')>(),surfaceDetail:(plain:MeshStandardMaterial)=>plain,
}))

it('keeps wall colours, swaying crowns and reflective windows separate on Pihlajakatu',()=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture())
  const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},strokeRect(){},fillText(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
  try {
    const {scenery}=narrowStreetGround()
    const meshes=scenery.children.filter((m): m is Mesh<BufferGeometry,MeshStandardMaterial>=>m instanceof Mesh && m.material instanceof MeshStandardMaterial)
    const palettes=meshes.filter(m=>m.material.vertexColors && m.material.flatShading)
    expect(palettes).toHaveLength(2)
    const walls=[0xe6cc99,0xc28065,0x9caeaa],leaves=[0x6f9450,0x86a65d,0x7a9c55,0x2f5340,0x527a57]
    const sways=(mesh:Mesh)=>mesh.material instanceof MeshStandardMaterial && mesh.material.customProgramCacheKey()==='sway'
    expect(palettes.filter(sways)).toHaveLength(1)
    for(const mesh of palettes) {
      expect(mesh.castShadow && mesh.receiveShadow).toBe(true)
      const tint=mesh.geometry.getAttribute('color')
      expect(tint.count).toBe(mesh.geometry.getAttribute('position').count)
      const colour=new Color(),paints=new Set<number>()
      for(let i=0;i<tint.count;i+=3) {
        colour.fromBufferAttribute(tint,i)
        paints.add(colour.getHex())
        for(const j of [i+1,i+2]) {
          if(tint.getX(j)!==colour.r || tint.getY(j)!==colour.g || tint.getZ(j)!==colour.b)
            throw Error('Mismatched vertex colours on triangle '+i/3)
        }
      }
      for(const paint of [...walls,...leaves]) expect(paints.has(paint)).toBe((sways(mesh)?leaves:walls).includes(paint))
      expect(paints.has(0x54737a)).toBe(false)
    }
    const glass=meshes.find(m=>m.material.color.getHex()===0x54737a)
    expect(glass?.material.roughness).toBe(0.15)
    meshes.forEach(m=>m.geometry.dispose())
  } finally {loader.mockRestore();vi.unstubAllGlobals()}
})
