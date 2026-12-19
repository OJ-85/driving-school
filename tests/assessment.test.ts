import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { areas, assess, eventsFor, examFailure, skillGoals } from '../src/learning/assessment'
import { startRoad } from '../src/sim/exam-route'
import { sharedStreet } from '../src/sim/shared-street'
import lawRegister from '../src/content/finlex-reviews.json'
import { junctionRules, neutral, start, step } from '../src/sim/intersection'
import { cycleTurn, startCycleTurn } from '../src/sim/cycle-turn'
import { crossings, startCrossing } from '../src/sim/crossing'
import { leftTurn, startLeftTurn } from '../src/sim/left-turn'
import { busStop, startBusStop } from '../src/sim/bus-stop'
import { laneChange, startLaneChange } from '../src/sim/lane-change'
import { parking, startParking } from '../src/sim/parking'
import cityLessons from '../src/content/city-lessons.json'
import ruralLessons from '../src/content/rural-lessons.json'
import { riskLessons } from '../src/content/risk-lessons'
import { startNight } from '../src/sim/night-road'
import { ruralEntry, startRuralEntry } from '../src/sim/rural-entry'
import { overtaking, startOvertaking } from '../src/sim/overtaking'
import { signposted, startSignposted } from '../src/sim/signposted'
import { startMotorway } from '../src/sim/motorway'
import { motorway } from '../src/content/motorway-road'
import { sectionLabel } from '../src/content/law-reviews'
import { departure, startDeparture } from '../src/sim/departure'
import { narrowStreet } from '../src/sim/narrow-street'
import { roundabout } from '../src/sim/roundabout-road'
import { startRoundabout } from '../src/sim/roundabout'
import { schoolZone } from '../src/sim/school-zone'
import { drills, startPractice, stepPractice } from '../src/sim/practice'
import { exampleConflict, reconstruct, startSession } from '../src/sim/replay'
import { exerciseChoices } from '../src/view/exercises'

beforeAll(prepareCourseCollisions)

describe('practice assessment', () => {
  it('dates the law behind each turn event while keeping observation and clearance goals separate',()=>{
    const mapped=Object.assign({},...lawRegister.reviews.map(review=>review.rules))
    for (const drive of [
      {...startCycleTurn(),events:(Object.keys(cycleTurn.rules) as (keyof typeof cycleTurn.rules)[]).map((rule,tick)=>({rule,tick}))},
      {...startLeftTurn(),events:(Object.keys(leftTurn.rules) as (keyof typeof leftTurn.rules)[]).map((rule,tick)=>({rule,tick}))},
    ]) {
      for (const language of ['fi','sv','en'] as const) {
        const events=eventsFor(drive,language)
        expect(events).toHaveLength(drive.events.length)
        for (const [i,{rule}] of drive.events.entries()) {
          const signal=rule==='redLight'||rule==='amberLight'
          const refs=mapped[(signal?'junction-rules':drive.world)+'.'+rule]
          const {section,lawCheckedOn}=events[i]
          if (section.startsWith('Harjoituksen')) {
            expect(refs).toBeUndefined()
            expect(lawCheckedOn).toBeUndefined()
            continue
          }
          expect(lawCheckedOn).toBe(signal?'2026-12-04':'2026-12-15')
          const provisions=Array.from(section.matchAll(/([\d ,ja]+)§/g),match=>match[1].match(/\d+/g)??[]).flat()
          if(signal) provisions.push('liite2-'+section.at(-1))
          expect(refs).toEqual([...provisions,...(section.match(/\b[A-Z]\d+\b/g)??[])])
        }
      }
    }
  })
  it('tracks the cited provisions for crossing and shared-street driving rules',()=>{
    const mapped=Object.assign({},...lawRegister.reviews.map(review=>review.rules))
    for (const [family,rules] of [['crossings',crossings.rules],['shared-street',sharedStreet.rules]] as const) {
      for (const [key,rule] of Object.entries(rules)) {
        const [sections,rest='']=rule.section.split('§')
        const refs=[...(sections.match(/\d+/g)??[]),...(rest.match(/\b[A-Z]\d+\b/g)??[])]
        expect(mapped[family+'.'+key]).toEqual(refs.length ? refs : undefined)
      }
    }
    const exam=eventsFor({...startRoad(),events:[{tick:120,at:80,rule:'yield'},{tick:180,at:90,rule:'stop'}]})
    expect(exam[0]).toMatchObject({section:'27 §, 1 mom.',lawCheckedOn:crossings.checked,practicePack:'crossing'})
    expect(exam[1]).toMatchObject({section:'Liite 3.2, B6',lawCheckedOn:crossings.checked,practicePack:'yielding'})
  })
  it('shows the priority rule for the junction and dates only reviewed feedback',()=>{
    for (const [junction,section] of [['right','24 ja 25 §'],['yield','25 § ja liite 3.2, B5'],['stop','25 § ja liite 3.2, B6']] as const) {
      const [yieldEvent,collision,scan]=eventsFor({...start(85,junction),events:[
        {tick:10,rule:'yield',side:junction==='right'?'right':'left'}, {tick:11,rule:'collision'}, {tick:12,rule:'scan'},
      ]})
      expect(yieldEvent).toMatchObject({section,lawCheckedOn:crossings.checked})
      expect(collision).toMatchObject({section:'24 § ja 28 § 1 mom.',lawCheckedOn:crossings.checked})
      expect(scan.lawCheckedOn).toBeUndefined()
    }
  })
  it.each(['sv','en'] as const)('translates junction evidence in %s while preserving its grades, sources and timing', language => {
    for (const junction of ['empty','right','yield','stop'] as const) {
      const completed = {...start(85,junction),outcome:'finished' as const,stoppedAtLine:junction === 'stop'}
      const original = assess(completed), translated = assess(completed,language)
      for (const [i,row] of original.scores.entries()) {
        expect(translated.scores[i].grade).toBe(row.grade)
        if (row.strength) expect(translated.scores[i].strength).not.toBe(row.strength)
      }
    }
    const stop = {...start(85,'stop'),outcome:'finished' as const,events:[
      {tick:120,rule:'stop' as const}, {tick:156,rule:'yield' as const,side:'left' as const},
      {tick:158,rule:'nearMiss' as const,side:'right' as const,closePass:{gap:0.007,speedKmh:23.6}},
    ]}
    const original = assess(stop), translated = assess(stop,language)
    expect(translated.suggestion).toEqual(original.suggestion)
    expect(translated.scores.map(row => row.grade)).toEqual(original.scores.map(row => row.grade))
    for (const [i,event] of translated.events.entries()) {
      const {title,tip,...facts} = original.events[i]
      expect(event).toMatchObject(facts)
      expect(event.title).not.toBe(title)
      expect(event.tip).not.toBe(tip)
    }
    expect(translated.events[1].title).toContain(language === 'sv' ? 'från vänster' : 'from the left')
    expect(translated.events[2].tip).toContain('under 1 cm')
    expect(translated.events[2].tip).toContain('24 km/h')
    expect(translated.events[2].lawCheckedOn).toBeUndefined()
    const right = eventsFor({...start(85,'right'),events:[{tick:120,rule:'yield',side:'right'}]},language)[0]
    expect(right.tip).toContain(language === 'sv' ? 'Väj för trafik från höger.' : 'Give way to traffic from the right.')
  })
  it.each(['sv','en'] as const)('translates crossing and roundabout evidence in %s without changing the assessed drive', language => {
    const van = startCrossing('screened',85), turn = startCycleTurn(), ring = startRoundabout()
    for (const drive of [startCrossing('walking',85),van,{...van,stoppedBeside:true},turn,ring]) {
      const completed = {...drive,outcome:'finished' as const}
      const original = assess(completed), translated = assess(completed,language)
      for (const [i,row] of original.scores.entries()) {
        expect(translated.scores[i].grade).toBe(row.grade)
        if (row.strength) expect(translated.scores[i].strength).not.toBe(row.strength)
      }
    }
    expect(assess({...van,outcome:'finished'},language).scores[2].strength).toBeUndefined()
    const crossingEvents = (['pass','yield','nearMiss','contact'] as const).map((rule,tick) => ({rule,tick,
      ...(rule === 'nearMiss' && {closePass:{gap:0.19,speedKmh:22.6}})}))
    const turnEvents = (['mirror','shoulder','signal','yield','contact','route','solidLine','laneArrow'] as const).map((rule,tick) => ({rule,tick}))
    const ringEvents = (['yield','contact','direction','route','exit','early','signal'] as const).map((rule,tick) => ({rule,tick}))
    for (const drive of [{...van,events:crossingEvents},{...turn,events:turnEvents},{...ring,events:ringEvents}]) {
      const original = assess(drive), translated = assess(drive,language)
      expect(translated.suggestion).toEqual(original.suggestion)
      expect(translated.scores.map(row => row.grade)).toEqual(original.scores.map(row => row.grade))
      for (const [i,event] of translated.events.entries()) {
        const {title,tip,...facts} = original.events[i]
        expect(event).toMatchObject(facts)
        expect(event.title).not.toBe(title)
        expect(event.tip).not.toBe(tip)
      }
    }
    const nearMiss = eventsFor({...van,events:crossingEvents},language)[2]
    expect(nearMiss.tip).toContain('19 cm')
    expect(nearMiss.tip).toContain('23 km/h')
    expect(nearMiss.lawCheckedOn).toBe(crossings.checked)
    expect(eventsFor({...ring,events:ringEvents},language)[4].tip).toContain('Puistotie')
  })
  it.each(['sv','en'] as const)('translates all city lesson strengths while preserving the recorded grades in %s', language => {
    for (const id of cityLessons.flatMap(lesson => lesson.tasks)) {
      const completed = {...startSession(id,85),outcome:'finished' as const}
      const original = assess(completed), translated = assess(completed,language)
      for (const [i,row] of original.scores.entries()) {
        expect(translated.scores[i].grade,id).toBe(row.grade)
        if (row.strength) {
          expect(translated.scores[i].strength,id).toBeTruthy()
          expect(translated.scores[i].strength,id).not.toBe(row.strength)
        }
      }
    }
  })
  it.each(['sv','en'] as const)('keeps city faults tied to the same vehicle, section, grade and replay tick in %s', language => {
    const events = <K extends string>(keys:readonly K[]) => keys.map((rule,i) => ({rule,tick:60+i}))
    const turn = {...startLeftTurn(85,leftTurn.scenarios.protected),
      events:(Object.keys(leftTurn.rules) as (keyof typeof leftTurn.rules)[]).map((rule,i) => ({rule,tick:120+i,actor:rule === 'contact' ? 1 : undefined}))}
    const drives = [
      {...start(85,'signalsRed'),events:events(['amberLight','redLight'] as const)},
      turn,
      {...startLaneChange(85,laneChange.scenarios.left),events:events(['mirror','shoulder','signal','rear','front','contact','kerb','missed'] as const)},
      {...startBusStop(85,busStop.scenarios.departure),events:events(['yield','distance','contact'] as const)},
      {...startParking(parking.scenarios.parallel),events:events(['signal','rear','position','alignment','reverse','contact','kerb','route'] as const)},
    ]
    for (const drive of drives) {
      const original = assess(drive), translated = assess(drive,language)
      expect(translated.suggestion).toEqual(original.suggestion)
      expect(translated.scores.map(row => row.grade)).toEqual(original.scores.map(row => row.grade))
      for (const [i,event] of translated.events.entries()) {
        const {title,tip,...facts} = original.events[i]
        expect(event).toMatchObject(facts)
        expect(event.title).not.toBe(title)
        expect(event.tip).not.toBe(tip)
        const section = sectionLabel(event.section,language)
        if (language === 'en' || !/^\d+ §$/.test(event.section)) expect(section).not.toBe(event.section)
      }
    }
    const contact = eventsFor(turn,language).find((_,i) => turn.events[i].rule === 'contact')!
    expect(contact.title).toContain(language === 'sv' ? 'bil 2' : 'car 2')
  })
  it.each(['sv','en'] as const)('translates the demonstrated strengths in every rural and motorway lesson in %s', language => {
    for (const id of ruralLessons.flatMap(lesson => lesson.tasks)) {
      const completed = {...startSession(id,85),outcome:'finished' as const}
      const original = assess(completed), translated = assess(completed,language)
      for (const [i,row] of original.scores.entries()) {
        expect(translated.scores[i].grade,id).toBe(row.grade)
        if (row.strength) {
          expect(translated.scores[i].strength,id).toBeTruthy()
          expect(translated.scores[i].strength,id).not.toBe(row.strength)
        }
      }
    }
    const meet = assess({...startOvertaking(85,overtaking.scenarios.meet),outcome:'finished'},language)
    const pass = assess({...startOvertaking(85,overtaking.scenarios.pass),outcome:'finished',passed:true},language)
    expect(meet.scores[1].strength).not.toBe(pass.scores[1].strength)
  })
  it.each(['sv','en'] as const)('keeps rural rule events, references, grades and practice recommendations tied to the same drive in %s', language => {
    const events = <K extends string>(keys:readonly K[]) => keys.map((rule,i) => ({rule,tick:60+i}))
    const allRules = <T extends object>(rules:T) => events(Object.keys(rules) as (keyof T & string)[])
    const motorwayDrive = {...startMotorway(85,motorway.scenarios.koivula),events:allRules(motorway.rules)}
    for (const drive of [
      motorwayDrive,
      {...startRuralEntry(85,ruralEntry.scenarios.right),events:allRules(ruralEntry.rules)},
      {...startSignposted(signposted.scenarios.rantala),events:allRules(signposted.rules)},
      {...startOvertaking(85,overtaking.scenarios.pass),events:events(['following','solid','outCheck','backCheck','signal','gap',
        'meeting','returnGap','contact','edge','speed'] as const)},
    ]) {
      const original = assess(drive), translated = assess(drive,language)
      expect(translated.suggestion).toEqual(original.suggestion)
      expect(translated.scores.map(row => row.grade)).toEqual(original.scores.map(row => row.grade))
      expect(translated.events).toHaveLength(original.events.length)
      for (const [i,event] of translated.events.entries()) {
        const {title,tip,...facts} = original.events[i]
        expect(event).toMatchObject(facts)
        expect(event.title).not.toBe(title)
        expect(event.tip).not.toBe(tip)
        if (!['B5','K3'].includes(event.section) && !(language === 'sv' && /^\d+ §(?: \d+ mom\.)?$/.test(event.section))) {
          expect(sectionLabel(event.section,language)).not.toBe(event.section)
        }
      }
    }
    const speed = eventsFor(motorwayDrive,language).find((_,i) => motorwayDrive.events[i].rule === 'speed')!
    expect(speed.lawCheckedOn).toBeTruthy()
    expect(sectionLabel(speed.section,language)).toContain('C32')
  })
  it.each(['sv','en'] as const)('translates evidence in all four risk lessons in %s without changing awarded grades', language => {
    for (const {id} of riskLessons.flatMap(lesson => lesson.tasks)) {
      const session = startSession(id,85)
      const run = {...session,outcome:'finished' as const,...(session.world === 'crossing' && {stoppedBeside:true})}
      const original = assess(run), translated = assess(run,language)
      for (const [i,row] of original.scores.entries()) {
        expect(translated.scores[i].grade,id).toBe(row.grade)
        if (row.strength) {
          expect(translated.scores[i].strength,id).toBeTruthy()
          expect(translated.scores[i].strength,id).not.toBe(row.strength)
        }
      }
    }
    const corner = startPractice('cornerIce')
    const runs = [
      ...(['inside','outside','start','end'] as const).map(edge => ({...corner,tick:230,outcome:'off-route' as const,
        cornerRun:{entry:{speedKmh:28,tick:206},edge}})),
      {...startNight(),outcome:'finished' as const,events:[{tick:120,rule:'glare' as const},{tick:580,rule:'missed' as const}]},
      {...start(85,'winterYield'),events:[{tick:135,rule:'snowbank' as const}]},
    ]
    for (const run of runs) {
      const original = assess(run), translated = assess(run,language)
      expect(translated.suggestion).toEqual(original.suggestion)
      expect(translated.scores.map(row => row.grade)).toEqual(original.scores.map(row => row.grade))
      expect(translated.events).toHaveLength(original.events.length)
      for (const [i,event] of translated.events.entries()) {
        const {title,tip,...facts} = original.events[i]
        expect(event).toMatchObject(facts)
        expect(event.title).not.toBe(title)
        expect(event.tip).not.toBe(tip)
      }
    }
  })
  it('indexes every selectable exercise by at least one assessed skill', () => {
    for (const { id } of exerciseChoices) {
      const goals = Object.keys(skillGoals(startSession(id, 85)))
      expect(goals.length, id).toBeGreaterThan(0)
      goals.forEach(area => expect(areas).toContain(area))
    }
  })
  it('offers the STOP task for anticipation while requiring the actual stop for a strength', () => {
    const stop = start(85, 'stop')
    expect(skillGoals(stop)).toHaveProperty(areas[2])
    expect(assess({ ...stop, outcome: 'finished' }).scores[2].grade).toBeNull()
    expect(assess({ ...stop, stoppedAtLine: true, outcome: 'finished' }).scores[2].grade).toBe(5)
  })
  it('classifies every published road rule into one of four areas and severities', () => {
    for (const rules of [junctionRules, cycleTurn.rules, crossings.rules, leftTurn.rules, departure.rules,
      narrowStreet.rules, roundabout.rules, schoolZone.rules]) {
      for (const rule of Object.values(rules)) {
        expect(areas).toContain(rule.area)
        expect(['huomio', 'virhe', 'vakava virhe', 'vaaratilanne']).toContain(rule.severity)
        expect(rule.tip).toBeTruthy()
        expect(rule.section).toBeTruthy()
      }
    }
  })
  it('credits the skill demonstrated in a clean drive and leaves untested areas empty', () => {
    let s = start()
    while (s.outcome === 'driving') {
      const wait = s.traffic[0].x >= -4
      s = step(s, { ...neutral, gas: !wait, brake: wait })
    }
    const report = assess(s)
    expect(report.scores.map(row => row.grade)).toEqual([null, 5, null, null])
    expect(report.scores[1].strength).toContain('esteettä')
    expect(report.suggestion).toBeUndefined()
  })
  it('ties a collision grade to the actual replay frame and records the danger', () => {
    const frames = reconstruct(exampleConflict())
    const { scores, weakest, events, suggestion } = assess(frames.at(-1)!)
    const crash = events.find(e => e.severity === 'vaaratilanne')!
    expect(frames[crash.tick].outcome).toBe('collision')
    expect(weakest?.worst).toBe(crash)
    expect(scores.map(row => row.grade)).toEqual([null, 1, null, null])
    expect(exerciseChoices.some(item => item.id === suggestion)).toBe(true)
  })
  it('keeps observations, ordinary mistakes and serious mistakes distinct', () => {
    const empty = assess({ ...start(85, 'empty'), outcome: 'finished', events: [{ tick: 100, rule: 'scan' }] })
    expect(empty.weakest?.grade).toBe(4)
    const result = assess({ ...startDeparture(), outcome: 'off-route', tick: 150, exit: 'wrong-lane',
      events: [{ rule: 'mirror', tick: 40 }, { rule: 'shoulder', tick: 40 }, { rule: 'traffic', tick: 110 }] })
    expect(result.scores.map(row => row.grade)).toEqual([2, 2, 3, null])
    expect(result.events.map(event => event.tick)).toEqual([40, 40, 110, 150])
    expect(examFailure(result.scores.map(row => row.grade), false, false)).toContain('kahden')
  })
  it('does not infer positive grades or faults from running out of time', () => {
    const result = assess({ ...start(), outcome: 'timeout' })
    expect(result.events).toEqual([])
    expect(result.scores.every(row => row.grade === null)).toBe(true)
    expect(result.weakest).toBeUndefined()
  })
  it('rates a submitted incomplete inspection and recommends its playable drill', () => {
    const report = assess(stepPractice(startPractice('inspection'), { ...neutral, cabin: 'finish' }))
    expect(report.scores.map(row => row.grade)).toEqual([null, null, null, 3])
    expect(report.weakest?.worst?.tip).toContain('istuin')
    expect(report.suggestion).toBe(drills.inspection.id)
  })
  it('separates a missed reversing check from a later cone contact', () => {
    const s = stepPractice({ ...startPractice('reverse'), gear: 'R', speed: -1 }, neutral)
    const end = stepPractice({ ...s, x: -3.5, z: 2, tick: 140 }, neutral)
    expect(end.outcome).toBe('collision')
    const report = assess(end)
    expect(report.events.map(e => e.tick)).toEqual([1, 141])
    expect(report.scores.map(row => row.grade)).toEqual([2, null, 3, null])
  })
  it.each(['sv','en'] as const)('keeps handling grades, event ticks and suggestions when assessed in %s', language => {
    const reversing = stepPractice({ ...startPractice('reverse'), gear:'R', speed:-1 }, neutral)
    const inspected = stepPractice(startPractice('inspection'), {...neutral, cabin:'door'})
    const runs = [
      stepPractice(inspected, {...neutral, cabin:'finish'}),
      stepPractice({ ...reversing, x:-3.5, z:2, tick:140 }, neutral),
      { ...startPractice('steering'), outcome:'off-route' as const, tick:234 },
      { ...startPractice('stop'), outcome:'collision' as const, contact:'edge' as const, tick:125 },
      { ...startPractice('stop'), outcome:'timeout' as const },
    ]
    for (const run of runs) {
      const canonical = assess(run), translated = assess(run, language)
      expect(translated.scores.map(row => row.grade)).toEqual(canonical.scores.map(row => row.grade))
      expect(translated.suggestion).toBe(canonical.suggestion)
      expect(translated.events.map(e => [e.tick,e.area,e.severity])).toEqual(canonical.events.map(e => [e.tick,e.area,e.severity]))
      for (const [i,event] of translated.events.entries()) {
        expect(event.title).not.toBe(canonical.events[i].title)
        expect(event.tip).not.toBe(canonical.events[i].tip)
      }
    }
    expect(assess(runs[0],language).events[0].tip).toContain(language === 'sv' ? 'säte, bilbälte, speglar' : 'seat, seat belt, mirrors')
    for (const variant of ['inspection','stop','steering','reverse'] as const) {
      const run = { ...startPractice(variant), outcome:'finished' as const }
      const original = assess(run).scores, translated = assess(run,language).scores
      for (const [i,row] of original.entries()) {
        expect(translated[i].grade).toBe(row.grade)
        if (row.strength) expect(translated[i].strength).not.toBe(row.strength)
      }
    }
  })
  it('recognizes each exam failure condition independently', () => {
    expect(examFailure([3, 5, 1, 4], false, false)).toContain('arvosana oli 1')
    expect(examFailure([2, 3, 4, 2], false, false)).toContain('kahden')
    expect(examFailure([3, 4, 5, 5], true, false)).toContain('vaaratilanne')
    expect(examFailure([5, 5, 5, 5], false, true)).toContain('keskeytti')
    expect(examFailure([null, null, 3, 2], false, false)).toBeNull()
  })
})
