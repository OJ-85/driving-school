// Windows WebKit can show only the page background after a WebGL canvas
// changes size, even though readPixels still returns the rendered scene.
// Keep the original canvas for layout, input, accessibility and WebGL.
// On this port only, present the completed frame before its buffer clears.
export function webglFrame(canvas: HTMLCanvasElement) {
  if (navigator.platform !== 'Win32' || navigator.vendor !== 'Apple Computer, Inc.') return

  const image = document.createElement('canvas')
  const context = image.getContext('2d', {alpha: false})
  if (!context) return

  // The driving view already has a positioned container. Give a map
  // its own so scrolling the dialog keeps the two surfaces aligned.
  const wrapper = canvas.closest('dialog') ? document.createElement('div') : undefined
  if (wrapper) {
    wrapper.className = 'map-surface'
    canvas.replaceWith(wrapper)
    wrapper.append(canvas)
  }
  const layer = document.createElement('div')
  layer.className = 'webgl-frame'
  layer.setAttribute('aria-hidden', 'true')
  layer.append(image)
  canvas.after(layer)
  return {
    present() {
      if (canvas.width !== image.width) image.width = canvas.width
      if (canvas.height !== image.height) image.height = canvas.height
      context.drawImage(canvas, 0, 0)
    },
    dispose() {
      layer.remove()
      wrapper?.replaceWith(canvas)
    },
  }
}
