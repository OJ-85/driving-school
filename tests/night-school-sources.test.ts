import {expect,it} from 'vitest'
import {reviews} from '../src/content/finlex-reviews.json'
import {sectionLabel} from '../src/content/law-reviews'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {correctionCue} from '../src/learning/instructor'
import {startRoad} from '../src/sim/exam-route'
import {nightRoad,startNight} from '../src/sim/night-road'
import {schoolText,schoolZone,startSchool} from '../src/sim/school-zone'

const speed={tick:42,rule:'limit',segment:1,limit:30,speed:9,at:400} as const
const children={...speed,tick:60,rule:'children',speed:7,at:440} as const
const street={...startSchool(),events:[speed,children]}
const exam={...startRoad(85),events:[speed,children]}
const night={...startNight(),events:[{tick:70,rule:'glare' as const},{tick:120,rule:'missed' as const}]}
const moose={...startNight('moose'),events:[{tick:62,rule:'animalContact' as const},{tick:62,rule:'animalMissed' as const}]}

it('registers only legal references and keeps recorded instructor sentences',()=>{
  const keys=reviews.flatMap(r=>Object.entries(r.rules??{})).filter(([id])=>/^(night-road|school-zone)\./.test(id))
  expect(Object.fromEntries(keys)).toEqual({
    'night-road.glare':['49'],'night-road.animalContact':['5'],
    'school-zone.limit':['8','C32'],'school-zone.children':['5','29'],
  })
  expect([...assess(street).events,assess(night).events[0]].map(e=>correctionCue(e.tip)))
    .toEqual(['school-zone-limit','school-zone-children','night-road-glare'])
})

it.each([street,exam,night,moose])('retains the evidence and localizes the $world report',end=>{
  const saved=assess(end)
  for(const language of ['fi','sv','en'] as const) {
    const report=translateSavedAssessment(saved,end,language)
    expect(report).toEqual(assess(end,language))
    for(const event of report.events) {
      expect(event.lawCheckedOn).toBe(event.section.startsWith('Harjoituksen') ? undefined : '2026-12-19')
      if(language!=='fi') expect(sectionLabel(event.section,language)).not.toMatch(/liite|harjoitu|kohta| ja | sekä /i)
    }
  }
})

it.each([street,exam,night])('does not retrofit new evidence or dates to old $world reports',end=>{
  const saved=assess(end)
  if(end.world==='night-road') {
    Object.assign(saved.events[0],{section:'49 §',title:'Kaukovalot häikäisivät vastaantulijaa',tip:nightRoad.rules.glare.tip})
  } else {
    Object.assign(saved.events[0],{section:'Liite 3.3, C32',tip:schoolZone.rules.limit.tip})
    saved.events[1].tip=schoolText(schoolZone.rules.children.tip)
  }
  for(const event of saved.events) delete event.lawCheckedOn
  for(const lang of ['sv','en'] as const) {
    const report=translateSavedAssessment(saved,end,lang)
    for(const [index,event] of report.events.entries()) {
      expect(event.title).not.toBe(saved.events[index].title)
      expect(event.tip).not.toBe(saved.events[index].tip)
      expect(event.tip).not.toMatch(/82|Din hastighet|Your speed/)
      expect(event.section).toBe(saved.events[index].section)
      expect(event.lawCheckedOn).toBeUndefined()
    }
  }
  saved.events[0].tip='Opettajan oma huomio'
  expect(translateSavedAssessment(saved,end,'en').events[0]).toEqual(saved.events[0])
})
