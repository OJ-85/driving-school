import {expect, it} from 'vitest'
import register from '../src/content/finlex-reviews.json'
import {sectionLabel} from '../src/content/law-reviews'
import {assess, eventsFor, translateSavedAssessment} from '../src/learning/assessment'
import {driveReport} from '../src/learning/history'
import {correctionCue} from '../src/learning/instructor'
import voice from '../src/content/instructor-voice.json'
import {overtaking, startOvertaking} from '../src/sim/overtaking'
import {ruralEntry, startRuralEntry} from '../src/sim/rural-entry'
import {ruralTour, startRuralTour} from '../src/sim/rural-tour'
import {motorway} from '../src/content/motorway-road'
import {startMotorway} from '../src/sim/motorway'
import {detour,signposted,startSignposted} from '../src/sim/signposted'

function findings<T extends object>(rules:T) {
  return (Object.keys(rules) as (keyof T & string)[]).map((rule,i)=>({rule,tick:60+i}))
}

const drives = [
  {...startRuralEntry(85,ruralEntry.scenarios.right),events:findings(ruralEntry.rules)},
  {...startOvertaking(85,overtaking.scenarios.pass),events:findings(overtaking.rules)},
  {...startRuralTour(85),events:findings(ruralTour.rules).map(e=>({...e,section:0}))},
  {...startMotorway(85,motorway.scenarios.koivula),events:findings(motorway.rules)},
  {...startSignposted(detour.scenarios.koskela,true),events:findings({...signposted.rules,closed:detour.closedRule})},
]
const exerciseOnly = new Set(['overtaking.edge','rural-tour.edge','rural-tour.speedCycle',
  'motorway.route','signposted.direction','signposted.edge'])

it('keeps the recorded instructor cues available in the final Finnish event tips',()=>{
  for(const drive of drives) {
    const feedback=eventsFor(drive)
    for (const [i,event] of drive.events.entries()) {
      const cue=drive.world+'-'+event.rule
      if (Object.hasOwn(voice,cue)) expect(correctionCue(feedback[i].tip),cue).toBe(cue)
    }
  }
})

it.each(drives)('ties each $world finding to its actual provisions in all three languages', drive=>{
  const original=eventsFor(drive)
  const ids=drive.events.map(e=>drive.world+'.'+e.rule)
  const rows=register.reviews.flatMap(review=>Object.entries(review.rules??{})
    .filter(([id])=>id.startsWith(drive.world+'.')).map(([id,refs])=>({id,refs,date:review.checked})))
  expect(rows.map(r=>r.id).sort()).toEqual(ids.filter(id=>!exerciseOnly.has(id)).sort())
  for(const language of ['fi','sv','en'] as const) {
    const feedback=eventsFor(drive,language)
    expect(feedback).toHaveLength(ids.length)
    for(const [i,event] of feedback.entries()) {
      const id=ids[i]
      expect(event.section,id).toBe(original[i].section)
      expect(event.tick,id).toBe(drive.events[i].tick)
      const label=sectionLabel(event.section,language)
      if(language==='en') expect(label,id).not.toMatch(/§|harjoitu|liite|kohta/i)
      if(language==='sv') expect(label,id).not.toMatch(/harjoitu|liite|kohta| ja /i)
      if(exerciseOnly.has(id)) {
        expect(event.lawCheckedOn,id).toBeUndefined()
        expect(event.section,id).toMatch(/^Harjoituksen /)
        continue
      }
      const row=rows.find(r=>r.id===id)!
      const sections=event.section.replace(/^Tieliikennelaki /,'').replace('30–33','30, 31, 32, 33').match(/^([\d ,ja]+)§/)?.[1].match(/\d+/g)??[]
      expect(row.refs,id).toEqual([...sections,...event.section.match(/\b[A-Z]\d+\b/g)??[]])
      expect(event.lawCheckedOn,id).toBe(row.date)
      expect(row.date,id).toBe(id==='motorway.speed'?'2026-12-04':'2026-12-19')
    }
  }
})

it('uses the scoring settings when explaining distance and surface targets',()=>{
  const [,pass,tour,motor]=drives
  for (const language of ['fi','sv','en'] as const) {
    const seconds={fi:'sekunnin',sv:'sekunder',en:'seconds'}[language]
    const gap=eventsFor(motor,language)[motor.events.findIndex(e=>e.rule==='gap')]
    expect(gap.tip).toContain(motorway.triggers.followingSeconds+' '+seconds)
    expect(gap.section).toContain('harjoituksen')
    for(const [rule,target] of [['following',overtaking.triggers.followingSeconds],['returnGap',overtaking.triggers.returnSeconds]] as const) {
      const event=eventsFor(pass,language)[pass.events.findIndex(e=>e.rule===rule)]
      expect(event.tip).toContain(target+' '+seconds)
      expect(event.section).toContain('harjoituksen')
    }
    const rough=eventsFor(tour,language)[tour.events.findIndex(e=>e.rule==='roughSpeed')]
    expect(rough.tip).toContain(ruralTour.scenarios.thaw.thaw.targetKmh+' km/h')
    expect(sectionLabel(rough.section,language)).not.toMatch(/Tieliikennelaki|Vägtrafiklagen|Road Traffic Act/)
  }
})

it('preserves the original reference and date when an older Koivula report is translated',()=>{
  const end={...startMotorway(85,motorway.scenarios.koivula),outcome:'off-route' as const,
    events:[{tick:120,rule:'missedExit' as const}]}
  const {assessment}=driveReport(end,end.scenarioId,'Koivula')
  const event=assessment.events[0]
  delete event.lawCheckedOn
  event.section='59 ja 60 §'
  event.tip='Jos ohitat liittymän, jatka seuraavaan liittymään. Suunnittele poistuminen opasteen kohdalla.'
  for(const language of ['sv','en'] as const) {
    const [translated]=translateSavedAssessment(assessment,end,language).events
    expect(translated.tip).toContain(language==='sv' ? 'Backa inte.' : 'Do not reverse.')
    expect(translated.section).toBe('59 ja 60 §')
    expect(translated.lawCheckedOn).toBeUndefined()
  }
})

it('translates a previous yield report without silently dating it or changing its reference',()=>{
  const end={...startRuralEntry(85,ruralEntry.scenarios.right),outcome:'finished' as const,
    events:[{tick:120,rule:'yield' as const}]}
  const {assessment}=driveReport(end,end.scenarioId,'Harjuntie')
  const event=assessment.events[0]
  delete event.lawCheckedOn
  event.section='B5'
  event.tip='Odota väliä, jossa ehdit liittyä maantielle häiritsemättä muuta liikennettä.'
  const saved=structuredClone(assessment)
  for(const language of ['sv','en'] as const) {
    const [translated]=translateSavedAssessment(saved,end,language).events
    expect(translated.title).toBe(assess(end,language).events[0].title)
    expect(translated.section).toBe('B5')
    expect(translated.lawCheckedOn).toBeUndefined()
  }
  expect(saved).toEqual(assessment)
  saved.events[0].tip='Opettajan oma huomio'
  expect(translateSavedAssessment(saved,end,'en').events[0]).toEqual(saved.events[0])
})
