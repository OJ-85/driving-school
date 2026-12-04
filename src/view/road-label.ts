import * as T from 'three'

export function roadLabel(scenery: T.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, background: string | null = '#294c46') {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 80
  const ctx = canvas.getContext('2d')!
  if (background) {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, 256, 80)
  }
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 54px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, canvas.height / 2 + 3, 228)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture, alphaTest: 0.5 }))
  panel.position.set(x, y, z)
  scenery.add(panel)
  return panel
}
