import * as T from 'three'

export function roadLabel(scenery: T.Object3D, text: string, circle: boolean, x: number, y: number, z: number, w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = circle ? 256 : 80
  const ctx = canvas.getContext('2d')!
  if (circle) {
    for (const [radius, color] of [[126, '#bc2324'], [100, '#ffdc4c']] as const) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(128, 128, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    ctx.fillStyle = '#294c46'
    ctx.fillRect(0, 0, 256, 80)
  }
  ctx.fillStyle = circle ? '#171a19' : '#ffffff'
  ctx.font = circle ? 'bold 138px sans-serif' : 'bold 54px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, canvas.height / 2 + 3, 228)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture, alphaTest: 0.5 }))
  panel.position.set(x, y, z)
  scenery.add(panel)
}
