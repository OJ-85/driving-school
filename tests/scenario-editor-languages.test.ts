import { expect, it } from 'vitest'
import { crossingDraft, junctionDraft, readAuthoredScenario, roundaboutDraft } from '../src/content/authored-scenario'
import { nightDraft } from '../src/content/authored-night'
import { sharedStreetDraft } from '../src/content/authored-shared-street'
import { cycleTurnDraft, leftTurnDraft } from '../src/content/authored-turns'
import { editorFields, editorText } from '../src/content/scenario-editor-text'
import { assess } from '../src/learning/assessment'
import { startCrossing } from '../src/sim/crossing'
import { authoredRecording, startRecording } from '../src/sim/replay'
import { sharedStreetCue } from '../src/sim/shared-street'
import { crossingCue } from '../src/view/exercises'

const drafts=[
  crossingDraft('runningChild'),junctionDraft('right'),roundaboutDraft('standard'),
  cycleTurnDraft('scooter'),leftTurnDraft('protected'),nightDraft('moose'),nightDraft('meeting'),
  sharedStreetDraft('walk'),sharedStreetDraft('cycle'),
]

it('keeps author text and simulation parameters identical across editor languages',()=>{
  for (const draft of drafts) {
    const written={...draft,title:'Katu nº 1 — Övning',brief:'Stop here. Odota rauhassa.'}
    for (const lang of ['fi','sv','en'] as const) {
      const restored=readAuthoredScenario(JSON.parse(JSON.stringify(written)),lang)
      expect(restored).toEqual(written)
      expect(startRecording(authoredRecording(restored))).toEqual(startRecording(authoredRecording(written)))
    }
  }
})

it('identifies every invalid numeric setting in the selected language',()=>{
  for (const draft of drafts) {
    for (const [key,value] of Object.entries(draft)) {
      if (key==='formatVersion' || typeof value!=='number') continue
      const invalid={...draft,[key]:-1}
      expect(()=>readAuthoredScenario(invalid)).toThrow('sallitun välin')
      for (const lang of ['sv','en'] as const) {
        const label=editorFields[lang][key as keyof typeof editorFields.en]
        expect(label).toBeTruthy()
        expect(()=>readAuthoredScenario(invalid,lang)).toThrow(label)
      }
    }
  }
})

it('uses localized errors for invalid imported combinations',()=>{
  for (const lang of ['fi','sv','en'] as const) {
    const copy=editorText[lang]
    expect(()=>readAuthoredScenario({...junctionDraft('empty'),density:'busy'},lang)).toThrow(copy.density)
    expect(()=>readAuthoredScenario({...junctionDraft('right'),seed:0.1},lang)).toThrow(copy.seed)
    expect(()=>readAuthoredScenario({...leftTurnDraft('protected'),initialArrow:'blue'},lang)).toThrow(copy.arrow)
    expect(()=>readAuthoredScenario({...nightDraft('deer'),brief:'  '},lang)).toThrow(copy.labels)
    expect(()=>readAuthoredScenario({...crossingDraft('walking'),conditions:'other'},lang)).toThrow(copy.crossing)
  }
})

it('translates cues and post-drive strengths for the child crossing and all shared street templates',()=>{
  const child=startCrossing('runningChild',85,crossingDraft('runningChild'))
  expect(crossingCue(child,'en')).toMatch(/child is on the pavement/)
  expect(crossingCue({...child,runStartedAt:1},'sv')).toContain('Barnet springer')
  for (const template of ['home','walk','cycle'] as const) {
    const state=startRecording(authoredRecording(sharedStreetDraft(template)))
    if (state.world!=='shared-street') throw Error('Wrong street template')
    for (const lang of ['en','sv'] as const) {
      expect(sharedStreetCue(state,lang)).not.toBe(sharedStreetCue(state))
      const end={...state,outcome:'finished' as const}
      const strength=assess(end,lang).scores.find(s=>s.strength)?.strength
      expect(strength).toBeTruthy()
      expect(strength).not.toBe(assess(end).scores.find(s=>s.strength)?.strength)
    }
  }
})
