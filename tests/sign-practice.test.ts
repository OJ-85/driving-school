import { describe,expect,it } from 'vitest'
import { answerLabel, retrySigns, signCards, signIds, signPassKey, signReference, signRound } from '../src/learning/sign-practice'
import { signGroups, signUrl, speedSigns, type SignId } from '../src/content/traffic-signs'
import { signStudyCard } from '../src/content/sign-library-text'

describe('traffic sign recognition',() => {
  it.each(['fi','sv','en'] as const)('keeps the confused sign in a fresh set of four distinct pictures and names in %s', language => {
    for (const id of signIds) {
      const [original] = signRound([id],new Set(),() => .24,language)
      const wrong = original.choices.find(choice => choice !== id)!
      const [retry] = retrySigns([{...original,answer:wrong}],language,() => .78)
      expect(retry.id).toBe(id)
      expect(retry.answer).toBeUndefined()
      expect(retry.choices).toContain(wrong)
      for (const question of [original,retry]) {
        expect(question.choices).toHaveLength(4)
        expect(question.choices).toContain(id)
        expect(new Set(question.choices.map(choice => answerLabel(choice,language))).size).toBe(4)
        expect(new Set(question.choices.map(choice => signStudyCard(choice,language).alt)).size).toBe(4)
        expect(new Set(question.choices.map(signUrl)).size).toBe(4)
      }
    }
  })

  it('only retries answered mistakes and follows the latest selection on a repeated mistake', () => {
    const round = signRound(['B5','B6','B7'],new Set())
    round[0].answer = round[0].id
    const missed = round[1]
    missed.answer = missed.choices.find(choice => choice !== missed.id)
    const retry = retrySigns(round,'fi')
    expect(retry).toHaveLength(1)
    expect(retry[0].id).toBe(missed.id)
    retry[0].answer = retry[0].choices.find(choice => choice !== missed.id && choice !== missed.answer)
    expect(retrySigns(retry,'fi')[0].choices).toContain(retry[0].answer)
    retry[0].answer = missed.id
    expect(retrySigns(retry,'fi')).toEqual([])
  })

  it('covers the entire library with visual descriptions and sign-specific sources',() => {
    expect(Object.keys(signCards).sort()).toEqual([...signIds].sort())
    for (const id of signIds) {
      expect(signStudyCard(id, 'fi')).toEqual(signCards[id])
      expect(signCards[id].alt.length).toBeGreaterThan(20)
      expect(signCards[id].explanation.length).toBeGreaterThan(20)
      expect(signReference(id)).toContain(', ' + id.split('_')[0])
      expect(signReference(id)).not.toContain('undefined')
    }
  })
  it.each(['sv','en'] as const)('describes each translated sign distinctly within its group in %s', language => {
    for (const group of Object.keys(signGroups)) {
      const ids = signIds.filter(id => id.startsWith(group))
      const descriptions = new Set<string>()
      for (const id of ids) {
        const card = signStudyCard(id, language)
        expect(card.alt.trim(), id).toBeTruthy()
        expect(card.explanation.trim(), id).toBeTruthy()
        expect(card.explanation, id).not.toEqual(signCards[id].explanation)
        descriptions.add(card.alt)
      }
      expect(descriptions.size).toBe(ids.length)
    }
  })
  it.each(['sv','en'] as const)('uses the pictured value for each speed limit in %s', language => {
    for (const [limit, id] of Object.entries(speedSigns)) {
      const card = signStudyCard(id!, language)
      expect(card.alt.match(/\d+/g), id).toEqual([limit])
      expect(card.explanation, id).toContain(limit + ' km/h')
    }
  })
  it('eventually asks every unlearned sign before filling rounds with previous successes',() => {
    const passed = new Set<string>()
    for (let i=0;i<Math.ceil(signIds.length/8);i++) {
      const round = signRound(signIds,passed)
      expect(round).toHaveLength(8)
      expect(new Set(round.map(q => q.id)).size).toBe(8)
      for (const q of round) passed.add(signPassKey(q.id))
    }
    expect(passed.size).toBe(signIds.length)
  })
  it('keeps questions within the group and supplies four unique alternatives even in the smallest group',() => {
    for (const group of Object.keys(signGroups)) {
      const pool = signIds.filter(id => id.startsWith(group))
      for (const q of signRound(pool,new Set(),() => 0.53)) {
        expect(pool).toContain(q.id)
        expect(q.choices).toContain(q.id)
        expect(q.choices.length).toBe(4)
        expect(new Set(q.choices.map(id => answerLabel(id))).size).toBe(4)
      }
    }
  })
  it('offers four distinct answers in the selected language for every sign, including a one-sign search', () => {
    for (const language of ['sv','en'] as const) {
      for (const id of signIds) {
        const [question] = signRound([id],new Set(),() => 0.53,language)
        expect(question.id).toBe(id)
        expect(question.choices).toContain(id)
        expect(new Set(question.choices.map(choice => answerLabel(choice, language))).size).toBe(4)
      }
    }
  })
  it('keeps equivalent arrows as separate practice cards with a single correct meaning',() => {
    const arrows: SignId[] = ['D1.1','D1.4','D1.2','D1.5']
    const round = signRound(arrows,new Set(),() => 0)
    expect(round.map(q => q.id).sort()).toEqual([...arrows].sort())
    expect(answerLabel('D1.1')).toBe(answerLabel('D1.4'))
    expect(answerLabel('D1.2')).toBe(answerLabel('D1.5'))
    for (const q of round) {
      expect(q.choices).toContain(q.id)
      expect(new Set(q.choices.map(id => answerLabel(id))).size).toBe(4)
    }
  })
  it('covers all 57 guide-sign entries and their illustrated variants in the reviewed annex',()=>{
    const guides = signIds.filter(id=>id.startsWith('F'))
    expect(guides).toHaveLength(84)
    expect([...new Set(guides.map(id=>id.split('.')[0]))]).toEqual(Array.from({length:57},(_,i)=>'F'+(i+1)))
    for (const id of guides) expect(signReference(id)).toContain('liite 3.6, '+id+' · Lakiviite tarkistettu')
    const transfers = guides.filter(id=>id.startsWith('F18.'))
    expect(new Set(transfers.map(id => answerLabel(id))).size).toBe(5)
    expect(answerLabel('F54.1')).toBe(answerLabel('F54.2'))
  })
  it('covers traffic-control signs and distinguishes directional markers',()=>{
    const controls = signIds.filter(id=>id.startsWith('I'))
    expect(controls).toHaveLength(26)
    expect([...new Set(controls.map(id=>id.split('.')[0]))]).toEqual(Array.from({length:19},(_,i)=>'I'+(i+1)))
    for (const id of controls) expect(signReference(id)).toContain('liite 3.9, '+id+' · Lakiviite tarkistettu')
    expect(answerLabel('I3.1')).not.toBe(answerLabel('I3.2'))
    expect(answerLabel('I7.1')).not.toBe(answerLabel('I7.2'))
    expect(answerLabel('I2.1')).toBe(answerLabel('I2.2'))
  })
  it('covers the current supplementary plates and distinguishes appearance from legal meaning',()=>{
    const plates=signIds.filter(id=>id.startsWith('H'))
    expect(plates).toHaveLength(47)
    expect(plates).toEqual(expect.arrayContaining(['H12.14','H27','H17.1','H17.2','H17.3']))
    expect(plates).not.toContain('H14')
    expect(plates).not.toContain('H15')
    expect(answerLabel('H19.1')).toBe(answerLabel('H19.2'))
    expect(answerLabel('H22.1')).toBe(answerLabel('H22.2'))
    expect(new Set(['H17.1','H17.2','H17.3'].map(id=>answerLabel(id as SignId))).size).toBe(3)
    for (const id of plates) expect(signReference(id)).toContain('liite 3.8, '+id+' · Lakiviite tarkistettu')
  })
  it('retains individual speed limits and generates a new question for a missed sign alone',() => {
    const speeds: SignId[] = ['C32_2','C32_3','C32_4','C32_5']
    const round = signRound(speeds,new Set(),() => 0)
    expect(round.map(q => q.id).sort()).toEqual(speeds)
    expect(signRound(['B6','B6'],new Set(),() => 0.5).map(q => q.id)).toEqual(['B6'])
    expect(signRound(['B6'],new Set(),() => 0)[0].choices).not.toEqual(signRound(['B6'],new Set(),() => 0.9)[0].choices)
  })
})
