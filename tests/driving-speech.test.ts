import { expect, it } from 'vitest'
import { examRoadText } from '../src/content/exam-road-text'
import { startSession } from '../src/sim/replay'
import { HZ } from '../src/sim/vehicle'
import { navigationSpeech } from '../src/view/driving-speech'

it.each(['fi','sv','en'] as const)('uses the active exam and rural recording transcripts in %s', language => {
  const copy = examRoadText[language]
  expect(navigationSpeech(startSession('koivula-exam-route'), language)).toEqual({recording:'start', text:copy.voice.start})
  expect(navigationSpeech(startSession('koivula-rural-tour'), language)).toEqual({recording:'rural-tour/harjuntie', text:copy.rural.harjuntie})
  expect(navigationSpeech(startSession('soratie-kelirikko'), language)).toBeUndefined()
})

it('announces the signed destination once at departure, including on the diversion', () => {
  for (const [scenario, place] of [['koivula-signposted-rantala','Rantala'], ['koivula-detour-koskela','Koskela']]) {
    const start = startSession(scenario)
    const instruction = navigationSpeech(start, 'en')
    expect(instruction).toEqual({recording:'signposted/koivula-signposted-'+place.toLowerCase(), text:'Your destination is '+place+'. Follow the road signs.'})
    expect(navigationSpeech({...start, tick:7*HZ}, 'en')).toBeUndefined()
  }
})
