import {describe, expect, it} from 'vitest'
import {sectionLabel} from '../src/content/law-reviews'
import {theoryBank, theoryCitation} from '../src/content/theory'

describe('theory source labels', () => {
  it.each(['sv','en'] as const)('keeps every section, annex, point and sign in order in %s', language => {
    const identifiers = /[A-Z]?\d+(?:\.\d+)?/g
    for (const q of theoryBank) {
      const label = sectionLabel(q.section,language)
      expect(label,q.id).not.toMatch(/(?:^|\s)(ja|liitteet|liite|kohta|kohdat|sekä|tiemerkintä)(?:\s|$)/i)
      if (language === 'en') expect(label,q.id).not.toContain('§')
      expect(label.match(identifiers),q.id).toEqual(q.section.match(identifiers))
      expect(theoryCitation(q,language).title,q.id).toContain(', '+label)
      expect(sectionLabel(q.section,'fi')).toBe(q.section)
    }
  })

  it.each([
    ['81 §','81 §','section 81'],
    ['32, 35 ja 48 §','32, 35 och 48 §','sections 32, 35 and 48'],
    ['liite 3.6, F1–F3','bilaga 3.6, F1–F3','Annex 3.6, F1–F3'],
    ['11 § ja liite 3.1, A29.1','11 § och bilaga 3.1, A29.1','section 11 and Annex 3.1, A29.1'],
    ['35 ja 48 § sekä liite 3.5, E10','35 och 48 § samt bilaga 3.5, E10','sections 35 and 48 and Annex 3.5, E10'],
    ['8 § sekä liitteet 3.2 ja 3.4, B5 ja D2','8 § samt bilagorna 3.2 och 3.4, B5 och D2','section 8 and Annexes 3.2 and 3.4, B5 and D2'],
    ['5 ja 74 § sekä liite 2, kohta 2','5 och 74 § samt bilaga 2, punkt 2','sections 5 and 74 and Annex 2, point 2'],
    ['8 § ja tiemerkintä K3','8 § och vägmarkering K3','section 8 and road marking K3'],
  ])('translates %s', (source,sv,en) => {
    expect(sectionLabel(source,'sv')).toBe(sv)
    expect(sectionLabel(source,'en')).toBe(en)
  })

  it('preserves an unfamiliar qualification in full', () => {
    const source = '81 § ja harjoitusalueen lisäohje'
    expect(sectionLabel(source,'en')).toBe(source)
    expect(sectionLabel(source,'sv')).toBe(source)
  })
})
