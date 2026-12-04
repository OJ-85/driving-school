import { expect, it } from 'vitest'
import { signGroups, signNames, signUrl, speedSigns, type SignId } from '../src/content/traffic-signs'

it('resolves every named sign in its traffic-sign group and includes every bundled picture', () => {
  const sources = Object.keys(import.meta.glob('../src/art/signs/*.{svg,webp}')).map(path => path.split('/').pop()!.replace(/\.[^.]+$/, ''))
  const ids = Object.keys(signNames) as SignId[]
  expect(ids.sort()).toEqual(sources.sort())
  for (const id of ids) {
    expect(signGroups).toHaveProperty(id[0])
    expect(signUrl(id)).toBeTruthy()
  }
  expect(new Set(ids.map(id => id.split('_')[0])).size).toBeGreaterThanOrEqual(40)
})

it('assigns the signed number to each supplied C32 speed-limit picture', () => {
  for (const [limit,id] of Object.entries(speedSigns)) {
    expect(signNames[id!]).toBe('Nopeusrajoitus '+limit+' km/h')
  }
  expect(speedSigns[30]).toBe('C32_3')
  expect(speedSigns[40]).toBe('C32_4')
  expect(speedSigns[35]).toBeUndefined()
})
