import * as T from 'three'

// Shared by the neighbourhood and its landmarks so the static scene can
// merge all colours into two meshes, with and without cast shadows.
export const solidPaint=new T.MeshStandardMaterial({vertexColors:true,flatShading:true})
const shapes=new Map<T.BufferGeometry,Map<number,T.BufferGeometry>>()
const cube=new T.BoxGeometry()

// Only colour a private copy. Textured surfaces keep their UV coordinates.
export function paintVertices(shape:T.BufferGeometry,rgb:T.Color) {
  const colors=new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3),3)
  for(let i=0;i<colors.count;i++) colors.setXYZ(i,rgb.r,rgb.g,rgb.b)
  shape.setAttribute('color',colors)
  shape.deleteAttribute('uv')
}

export function solid(site:T.Group,base:T.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
  if(!shapes.has(base)) shapes.set(base,new Map())
  const palette=shapes.get(base)!
  let shape=palette.get(color)
  if(!shape) {
    shape=base.clone()
    paintVertices(shape,new T.Color(color))
    palette.set(color,shape)
  }
  const mesh=new T.Mesh(shape,solidPaint)
  mesh.scale.set(w,h,d)
  mesh.position.set(x,y,z)
  mesh.castShadow=y>0
  mesh.receiveShadow=true
  site.add(mesh)
  return mesh
}

export function block(site:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
  return solid(site,cube,color,x,y,z,w,h,d)
}
