import { expect, it } from 'vitest'
import { findSigns, signGroups, signName, signNames, signUrl, speedSigns, type SignId } from '../src/content/traffic-signs'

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

it('finds every catalog entry by each display name and combines names, sign codes and group filters', () => {
  for (const id of Object.keys(signNames) as SignId[]) {
    for (const language of ['fi','sv','en'] as const) {
      const name = signName(id, language)
      expect(name.trim()).not.toBe('')
      expect(findSigns(id[0], name)).toContain(id)
    }
  }
  expect(findSigns('C', '20 C32 speed')).toEqual(['C32_2'])
  expect(findSigns('', ' h 12.14 ')).toEqual(['H12.14'])
  expect(findSigns('B', 'vAjNiNgSpLiKt korsning')).toEqual(['B5'])
  expect(findSigns('A', 'obligatoriskt att stanna')).toEqual([])
})

it('assigns the signed number to each supplied C32 speed-limit picture', () => {
  for (const [limit,id] of Object.entries(speedSigns)) {
    expect(signNames[id!]).toBe('Nopeusrajoitus '+limit+' km/h')
  }
  expect(speedSigns[30]).toBe('C32_3')
  expect(speedSigns[40]).toBe('C32_4')
  expect(speedSigns[35]).toBeUndefined()
})
