import * as T from 'three'
import { expect, it, vi } from 'vitest'
import { createLowSun, lowSunDirection } from '../src/view/low-sun'

it('draws the veil toward an exposed sun and blocks it behind street furniture or the pedestrian', () => {
  const lighting = createLowSun(new T.Scene())
  const camera = new T.PerspectiveCamera()
  const street = new T.Group(), walker = new T.Group()
  const renderer = {autoClear:true, render:vi.fn()}
  camera.position.set(1.46,1.38,49.55)
  camera.lookAt(camera.position.clone().add(lowSunDirection))
  lighting.positionAt(camera.position.x,camera.position.z)
  const ray = lighting.sun.position.clone().sub(camera.position).normalize()
  expect(ray.distanceTo(lowSunDirection)).toBeLessThan(1e-10)
  // Glare fades over 200 ms; each draw here comes a quarter of a second after the last.
  let now = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const draw = () => { now += 250; lighting.drawGlare(renderer,camera,street,walker) }
  draw()
  expect(renderer.render).toHaveBeenCalledTimes(1)
  expect(renderer.autoClear).toBe(true)

  const blocker = new T.Mesh(new T.BoxGeometry(1,1,1))
  blocker.position.copy(camera.position).addScaledVector(lowSunDirection,12)
  for (const group of [street,walker]) {
    group.add(blocker)
    group.updateMatrixWorld(true)
    draw()
    expect(renderer.render).toHaveBeenCalledTimes(1)
    group.remove(blocker)
  }
  camera.lookAt(camera.position.clone().sub(lowSunDirection))
  draw()
  expect(renderer.render).toHaveBeenCalledTimes(1)
  vi.restoreAllMocks()
})

it('fades the veil instead of switching it off when a post passes the sun', () => {
  const lighting = createLowSun(new T.Scene())
  const camera = new T.PerspectiveCamera()
  const street = new T.Group(), walker = new T.Group()
  const renderer = {autoClear:true, render:vi.fn()}
  camera.position.set(1.46,1.38,49.55)
  camera.lookAt(camera.position.clone().add(lowSunDirection))
  lighting.positionAt(camera.position.x,camera.position.z)
  let now = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  lighting.drawGlare(renderer,camera,street,walker)
  const blocker = new T.Mesh(new T.BoxGeometry(1,1,1))
  blocker.position.copy(camera.position).addScaledVector(lowSunDirection,12)
  street.add(blocker)
  street.updateMatrixWorld(true)
  now += 50
  lighting.drawGlare(renderer,camera,street,walker)
  expect(renderer.render).toHaveBeenCalledTimes(2)
  now += 200
  lighting.drawGlare(renderer,camera,street,walker)
  expect(renderer.render).toHaveBeenCalledTimes(2)
  vi.restoreAllMocks()
})
