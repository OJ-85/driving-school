import {expect,it} from 'vitest'
import {localizedTheoryQuestion,theoryBank,theoryCitation} from '../src/content/theory'
import {theoryPictureUrl} from '../src/content/theory-picture-assets'
import {ruralTourPictures} from '../src/content/theory-rural-tour-pictures'
import {assess} from '../src/learning/assessment'
import {startRuralTour} from '../src/sim/rural-tour'

it('resolves each rural road picture and comparison in the selected language',()=>{
  expect(ruralTourPictures).toHaveLength(13)
  expect(ruralTourPictures.filter(q=>q.comparison)).toHaveLength(6)
  for(const q of ruralTourPictures){
    expect(theoryBank.find(item=>item.id===q.id)).toBe(q)
    for(const language of ['fi','sv','en'] as const){
      const {question,language:actual}=localizedTheoryQuestion(q,language)
      expect(actual).toBe(language)
      if(question.kind!=='picture') throw Error(q.id)
      expect(question.scene.scenarioId).toBe('koivula-rural-tour')
      expect(question.correct).toBe(q.correct)
      expect(theoryPictureUrl(q.id,language)).toBeTruthy()
      if(language!=='fi'){
        expect(theoryPictureUrl(q.id,language)).not.toBe(theoryPictureUrl(q.id))
        expect(question.prompt).not.toBe(q.prompt)
      }
      if(language==='en') expect(theoryCitation(q,language).title).toContain('section')
      if(question.comparison){
        const reference=ruralTourPictures.find(item=>item.id===question.comparison!.reference.id)!
        const localized=localizedTheoryQuestion(reference,language).question
        if(localized.kind!=='picture') throw Error(reference.id)
        expect(question.comparison.reference.description).toBe(localized.scene.description)
      }
    }
  }
})

it('preserves rural driving grades and road names when translating feedback',()=>{
  const state={...startRuralTour(85),outcome:'off-route' as const,
    events:[{tick:120,section:1,rule:'limit' as const},{tick:180,section:1,rule:'edge' as const}]}
  const fi=assess(state)
  for(const language of ['sv','en'] as const){
    const result=assess(state,language)
    expect(result.scores.map(row=>row.grade)).toEqual(fi.scores.map(row=>row.grade))
    for(const [i,event] of result.events.entries()){
      expect(event.title).toContain('Kylätie')
      expect(event.title).not.toBe(fi.events[i].title)
      expect(event.tip).not.toBe(fi.events[i].tip)
    }
  }
})
