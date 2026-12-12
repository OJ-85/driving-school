import { expect, it } from 'vitest'
import { knownTheoryCards, theoryIds } from '../src/learning/theory-sync'

const id = [...theoryIds][0]
const card = { id, passed: true, updated: 5, step: null, dueDay: 0 }

it('drops cards for removed questions one by one instead of rejecting the sync', () => {
  expect(knownTheoryCards([card, { ...card, id: 'removed-question' }])).toEqual([card])
  expect(knownTheoryCards([{ ...card, id: 'removed-question' }])).toEqual([])
})

it('still rejects malformed or duplicated cards', () => {
  expect(knownTheoryCards('cards')).toBeUndefined()
  expect(knownTheoryCards([card, card])).toBeUndefined()
  expect(knownTheoryCards([{ ...card, step: 99 }])).toBeUndefined()
  expect(knownTheoryCards([{ ...card, id: 7 }])).toBeUndefined()
})
