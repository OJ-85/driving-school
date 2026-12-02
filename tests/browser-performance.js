// Playwright CLI. Record these measurements on each target device with all three mirrors visible.
async page => {
  await page.setViewportSize({ width: 1760, height: 792 })
  const exercise = await page.locator('#exercise').inputValue()
  const density = await page.locator('#traffic-options').isVisible() ? await page.locator('#traffic-density').inputValue() : ''
  await page.reload()
  await page.getByLabel('Valitse harjoitus').selectOption(exercise)
  if (density) await page.getByLabel('Liikennetiheys').selectOption(density)
  const results = []
  for (const quality of ['standard', 'low']) {
    await page.getByLabel('Peilien tarkkuus ja päivitys').selectOption(quality)
    await page.getByRole('button', { name: quality === 'standard' ? 'Aloita harjoitus' : 'Jatka ajoa' }).click()
    await page.keyboard.down('ArrowDown')
    await page.getByRole('group', { name: 'Ohjaamon peilit' }).waitFor()
    await page.waitForTimeout(1000)
    results.push(await page.evaluate(async () => {
      const canvas = document.querySelector('canvas')
      const gl = canvas.getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const times = []
      const sample = () => new Promise(resolve => requestAnimationFrame(resolve))
      const start = await sample()
      let prev = start
      while (prev - start < 5000) {
        const now = await sample()
        times.push(now - prev)
        prev = now
      }
      times.sort((a, b) => a - b)
      return {
        exercise: document.querySelector('#exercise').value,
        density: document.querySelector('#traffic-density').value,
        quality: document.querySelector('#mirror-quality').value,
        renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        pixels: [canvas.width, canvas.height], frames: times.length,
        fps: Math.round(1000 * times.length / (prev - start)),
        p95Milliseconds: Math.round(times[Math.ceil(times.length * 0.95) - 1]),
      }
    }))
    await page.keyboard.press('Escape')
    await page.keyboard.up('ArrowDown')
  }
  return results
}
