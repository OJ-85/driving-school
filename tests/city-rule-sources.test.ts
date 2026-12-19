import {expect,it} from 'vitest'
import {reviews} from '../src/content/finlex-reviews.json'
import voice from '../src/content/instructor-voice.json'
import {sectionLabel} from '../src/content/law-reviews'
import {assess,eventsFor,translateSavedAssessment} from '../src/learning/assessment'
import {correctionCue} from '../src/learning/instructor'
import {busStop,startBusStop} from '../src/sim/bus-stop'
import {departure,startDeparture} from '../src/sim/departure'
import {laneChange,startLaneChange} from '../src/sim/lane-change'
import {parking,startParking} from '../src/sim/parking'
import {narrowStreet,startNarrowStreet} from '../src/sim/narrow-street'
import {startRoundabout} from '../src/sim/roundabout'
import {roundabout} from '../src/sim/roundabout-road'

function findings<T extends object>(rules:T) {
  return (Object.keys(rules) as (keyof T & string)[]).map((rule,i)=>({rule,tick:60+i}))
}
const bus={...startBusStop(85,busStop.scenarios.departure),events:findings(busStop.rules)}
const lane={...startLaneChange(85,laneChange.scenarios.zipper),events:findings(laneChange.rules)}
const curb={...startDeparture(),events:findings(departure.rules)}
const parked={...startParking(parking.scenarios.parallel),events:findings(parking.rules)}
const street={...startNarrowStreet(),events:findings(narrowStreet.rules)}
const ring={...startRoundabout(),events:findings(roundabout.rules)}
const exerciseOnly=new Set(['nearMiss','ambulanceNearMiss','followerNearMiss','kerb','missed',
  'curbPosition','curbAlignment','alignment','reverse','route','exit','edge','clearance',
  'outMirror','outShoulder','backMirror','backShoulder'])

it.each([bus,lane,curb,parked,street,ring])('matches each $world reference to the dated law register and keeps instructor cues',end=>{
  const rows=reviews.flatMap(review=>Object.entries(review.rules??{})
    .filter(([id])=>id.startsWith(end.world+'.')).map(([id,refs])=>({id,refs,date:review.checked})))
  const expected=end.events.filter(e=>!exerciseOnly.has(e.rule)).map(e=>end.world+'.'+e.rule)
  expect(rows.map(r=>r.id).sort()).toEqual(expected.sort())
  const original=assess(end)
  for(const language of ['fi','sv','en'] as const) {
    const next=assess(end,language)
    expect(translateSavedAssessment(original,end,language)).toEqual(next)
    expect(next.events).toHaveLength(end.events.length)
    for(const [i,event] of next.events.entries()) {
      const {tick,rule}=end.events[i]
      const id=end.world+'.'+rule
      expect(event.tick,id).toBe(tick)
      const cue=(end.world==='departure'?'curb-departure':end.world)+'-'+rule
      if(language==='fi' && Object.hasOwn(voice,cue)) expect(correctionCue(event.tip),id).toBe(cue)
      const label=sectionLabel(event.section,language)
      if(language!=='fi') expect(label,id).not.toMatch(/liite|harjoitu|kohta| ja | sekä /i)
      if(language==='en') expect(label,id).not.toMatch(/§|mom\./)
      if(exerciseOnly.has(rule)) {
        expect(event.section,id).toMatch(/^Harjoituksen /)
        expect(event.lawCheckedOn,id).toBeUndefined()
        continue
      }
      const sections=event.section.match(/^([\d ,ja]+)§/)?.[1].match(/\d+/g)??[]
      const signs=event.section.match(/\b[A-Z]\d+\b/g)??[]
      expect(rows.find(r=>r.id===id)).toEqual({id,refs:[...sections,...signs],date:'2026-12-19'})
      expect(event.lawCheckedOn,id).toBe('2026-12-19')
    }
  }
})

it.each(['fi','sv','en'] as const)('uses the actual observation, signal and gap thresholds in %s',language=>{
  const laneTips=eventsFor(lane,language)
  const tip=(rule:keyof typeof laneChange.rules)=>laneTips[lane.events.findIndex(e=>e.rule===rule)].tip
  const {observationSeconds,signalLeadSeconds,shortGapSeconds}=laneChange.triggers
  for(const check of ['mirror','shoulder'] as const) expect(tip(check)).toContain(observationSeconds+' s')
  expect(tip('signal')).toContain(signalLeadSeconds.toLocaleString(language)+' s')
  for(const key of ['front','slot'] as const) expect(tip(key)).toContain(shortGapSeconds.toLocaleString(language)+' s')
  expect(tip('slot')).toContain({fi:'takana ajavan',sv:'bakomvarande',en:'following car'}[language])
  const busTips=eventsFor(bus,language)
  const yieldTip=busTips[bus.events.findIndex(e=>e.rule==='yield')].tip
  expect(yieldTip).toContain(busStop.map.limit+' km/h')
  expect(yieldTip).toContain('60 km/h')
  expect(busTips[bus.events.findIndex(e=>e.rule==='distance')].tip).toContain(busStop.triggers.shortGapSeconds.toLocaleString(language)+' s')
  expect(eventsFor(curb,language).some(e=>e.tip.includes(signalLeadSeconds.toLocaleString(language)+' s'))).toBe(false)
})

it.each(['fi','sv','en'] as const)('separates measurements and route targets from legal duties in %s',language=>{
  const closePass={gap:.13,speedKmh:16,otherSpeedKmh:12}
  const [meeting,car]=eventsFor({...street,events:[
    {tick:120,rule:'meetingSpace',closePass},{tick:180,rule:'clearance',parkedIndex:1,closePass:{gap:.25,speedKmh:18}},
  ]},language)
  expect(meeting.tip).toContain('13 cm')
  expect(meeting.tip).toContain((.5).toLocaleString(language))
  expect(meeting.lawCheckedOn).toBe('2026-12-19')
  expect(car.tip).toContain('25 cm')
  expect(car.tip).toContain((.8).toLocaleString(language))
  expect(car.title).toContain('2')
  expect(car.lawCheckedOn).toBeUndefined()
  const third=startRoundabout(85,roundabout.scenarios.third)
  const [early,exit]=eventsFor({...third,events:[{tick:60,rule:'early'},{tick:90,rule:'exit'}]},language)
  expect(early.tip).toContain({fi:'toisen',sv:'andra',en:'second'}[language])
  expect(early.lawCheckedOn).toBe('2026-12-19')
  expect(exit.lawCheckedOn).toBeUndefined()
})

it('preserves earlier references, undated events and custom text across languages',()=>{
  for(const [end,rule,section,tip,title] of [
    [bus,'yield','26 §',busStop.rules.yield.tip],
    [lane,'signal','48 §',laneChange.rules.signal.tip],
    [lane,'slot','20 ja 35 § sekä liite 3.5, E30',laneChange.rules.slot.tip],
    [curb,'mirror','35 §',departure.rules.mirror.tip],
    [parked,'noParking','38 § ja liite 3.3, C38',parking.rules.noParking.tip],
    [parked,'discTime','40 §',parking.rules.discTime.tip],
    [parked,'position','38 § ja harjoituksen tavoiteruutu',parking.rules.position.tip],
    [ring,'yield','Merkki B5','Valitse liittymiseen väli, jossa ympyrässä ajava voi jatkaa vauhtiaan.'],
    [ring,'direction','Merkki D2',roundabout.rules.direction.tip],
    [ring,'outerExit','Harjoituksen reitti ja 35 §','Siirry ensin turvallisesti ulkokaistalle. Jos tila ei riitä, jatka kierrosta.','Poistuit suoraan sisäkaistalta'],
    [street,'signedYield','Liite 3.2, merkki B4',narrowStreet.rules.signedYield.tip],
  ] as const) {
    const saved=assess(end)
    const i=end.events.findIndex(e=>e.rule===rule)
    const row=saved.events[i]
    delete row.lawCheckedOn
    Object.assign(row,{section,tip})
    if(title) row.title=title
    for(const lang of ['sv','en'] as const) {
      const translated=translateSavedAssessment(saved,end,lang).events[i]
      expect(translated.tip).toBe(eventsFor(end,lang)[i].tip)
      expect(translated.title).toBe(eventsFor(end,lang)[i].title)
      expect(translated.section).toBe(section)
      expect(translated.lawCheckedOn).toBeUndefined()
    }
    expect(row.tip).toBe(tip)
    row.tip='Oma palaute'
    expect(translateSavedAssessment(saved,end,'en').events[i]).toEqual(row)
  }
})
