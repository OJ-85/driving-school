import * as T from 'three'
import { expect, it } from 'vitest'
import { createGpuSweep } from '../src/view/gpu-sweep'

it('releases geometry of long-hidden groups but never geometry a visible group shares', () => {
  const scene = new T.Scene()
  const shared = new T.BoxGeometry(), own = new T.BoxGeometry(), visibleOwn = new T.BoxGeometry()
  const hidden = new T.Group(), shown = new T.Group()
  hidden.add(new T.Mesh(shared), new T.Mesh(own))
  shown.add(new T.Mesh(shared), new T.Mesh(visibleOwn))
  scene.add(hidden, shown)
  const disposed = new Set<T.BufferGeometry>()
  for (const shape of [shared, own, visibleOwn]) shape.addEventListener('dispose', () => disposed.add(shape))
  const sweep = createGpuSweep(scene, 10, 30)
  for (let i = 0; i < 20; i++) sweep()
  hidden.visible = false
  for (let i = 0; i < 20; i++) sweep()
  expect(disposed.size).toBe(0)
  let freed = 0
  for (let i = 0; i < 40; i++) freed += sweep()
  expect(freed).toBe(1)
  expect([...disposed]).toEqual([own])
  // Shown again, the group is tracked afresh and can be released again later.
  hidden.visible = true
  sweep()
  hidden.visible = false
  for (let i = 0; i < 60; i++) freed += sweep()
  expect(freed).toBe(2)
})
