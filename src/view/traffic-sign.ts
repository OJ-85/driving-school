import * as T from 'three'
import { signUrl, speedSigns, type SignId } from '../content/traffic-signs'

export const signImages = new T.LoadingManager()
const loader = new T.TextureLoader(signImages)
const materials = new Map<SignId | number,T.MeshBasicMaterial>()
const plate = new T.PlaneGeometry(1,1)
const pole = new T.BoxGeometry(0.08,1,0.08)
const metal = new T.MeshStandardMaterial({color:0x849294})

export function postedSign(panel: T.Mesh, height = 2.55) {
  const group = new T.Group()
  const post = new T.Mesh(pole,metal)
  post.position.y = height/2
  post.scale.y = height
  post.castShadow = true
  panel.position.set(0,height,0.055)
  group.add(post,panel)
  return group
}

function signMaterial(texture: T.Texture) {
  texture.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({map:texture,alphaTest:0.45,side:T.DoubleSide})
  // Use the artwork's silhouette on both sides. The reverse of a roadside sign is bare metal.
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.25, 0.29, 0.28);')
  }
  return material
}

function face(material: T.MeshBasicMaterial, width: number, height: number) {
  const mesh = new T.Mesh(plate,material)
  mesh.scale.set(width,height,1)
  return mesh
}

export function signFace(id: SignId, width: number, height = width) {
  let material = materials.get(id)
  if (!material) {
    material = signMaterial(loader.load(signUrl(id)))
    materials.set(id,material)
  }
  return face(material,width,height)
}

export function speedFace(limit: number, width: number) {
  const id = speedSigns[limit]
  if (id) return signFace(id,width)
  // Edited road files can use a numeric limit outside the four supplied C32 pictures.
  let material = materials.get(limit)
  if (!material) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')!
    for (const [radius,color] of [[127,'#e4002b'],[111,'#ffcd00']] as const) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(128,128,radius,0,Math.PI*2)
      ctx.fill()
    }
    ctx.fillStyle = '#101820'
    ctx.font = 'bold 138px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(limit),128,134,210)
    material = signMaterial(new T.CanvasTexture(canvas))
    materials.set(limit,material)
  }
  return face(material,width,width)
}
