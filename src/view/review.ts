import { distractionCue } from '../sim/distraction'
import { assistActivity } from '../sim/driver-assists'
import { showAssistComparison } from './assist-comparison'
import { viewObscured } from '../sim/condensation'
import {exitConfig,parkingBrakeApplied} from '../sim/vehicle-exit'
import { inspectionSource } from '../content/technical-checks'
import { inspectionPart, inspectionText } from '../content/inspection-language'
import { inspectionReading } from '../sim/technical-inspection'
import { cityCueText } from '../content/city-cue-text'
import { cityReview } from '../content/city-feedback'
import { ruralReview } from '../content/rural-feedback'
import { nightRules, riskCourseSummaries, riskReview } from '../content/risk-feedback'
import { nightDrivingText } from '../content/night-driving-text'
import { manualReview } from '../content/manual-driving-review'
import { riskCueText } from '../content/risk-cue-text'
import { ruralCueText } from '../content/rural-cue-text'
import { HZ, junctions, lightsAt, rightJunctionIncident, yieldRight } from '../sim/intersection'
import { junctionWinter } from '../content/winter-junction'
import { assess, translateSavedAssessment } from '../learning/assessment'
import { showAssessment } from './assessment'
import { assessmentText, handlingStrengths } from '../content/assessment-translations'
import { clearanceReading, junctionFeedback } from '../content/junction-feedback'
import { junctionPractice } from '../content/junction-practice-text'
import { residentialReview, residentialRule, residentialStrengths } from '../content/residential-feedback'
import { crossingPracticeText, demisterText, sharedStreetText } from '../content/urban-practice-text'
import { translatedTask } from '../content/guided-task-translations'
import { sectionLabel, trafficAct, trafficActEditions } from '../content/law-reviews'
import { guidedTaskText } from '../content/guided-task-translations'
import { lessonOverview, type LessonLanguage } from '../content/lesson-translations'
import { lessons } from '../learning/lessons'
import { ruleDetail } from './rule-detail'
import { reconstruct, type Recording, type Session } from '../sim/replay'
import { ReplayFrames } from '../sim/replay-frames'
import { observationLog } from '../sim/observation'
import { cockpitGaze } from '../content/cockpit-language'
import { curbDepartureText } from '../content/curb-departure-text'
import { departure, departureTrafficPosition } from '../sim/departure'
import { detour, missedRouteSign, signposted } from '../sim/signposted'
import { cyclePractice, unsignedCycleText } from '../content/cycle-crossing-practice'
import { freeSignalText, freeText } from '../content/free-driving'
import { kallioText } from '../content/kallio-approach'
import { kallioYieldText } from '../content/kallio-crossings'
import { plannedText, routeLabel } from '../content/kallio-route-drive'
import { crossingMoment, kallioDrivingHint, passedOnRight, stationCrossing, stationHint } from './driving-speech'
import { queueDistance, queueText, stationCarLabels, stationChangeText, stationFork, stationLesson, stationText } from '../content/kamppi-station'
import { stationGap } from '../sim/kamppi'
import { nearestAhead } from '../sim/kamppi-traffic'
import { kallioReplayChecks, turnLabels } from './kallio-replay'
import { freeCue } from '../sim/free-driving'
import { overtaking } from '../sim/overtaking'
import { motorway } from '../content/motorway-road'
import { motorwayLimit, motorwayLimitChanges, upcomingMotorwayLimit } from '../sim/motorway'
import { thawRoad, thawWheelNames } from '../sim/gravel-thaw'
import { ruralTour } from '../sim/rural-tour'
import { examRoadText } from '../content/exam-road-text'
import { ruralEntry } from '../sim/rural-entry'
import { ruralEntryReplay } from './rural-entry-replay'
import { discClockTime, roundedDiscMinute, parking, parkingCrosswalkPosition, parkingJunctionPosition, parkingSignAt } from '../sim/parking'
import { signNames } from '../content/traffic-signs'
import { sharedStreet } from '../sim/shared-street'
import { roadworks, workLimit } from '../sim/roadworks'
import { railway, trainPhase } from '../sim/railway'
import { railwayText } from '../content/railway-text'
import { roadworksText } from '../content/roadworks-text'
import { busStop } from '../sim/bus-stop'
import { busLaneStage, laneChange } from '../sim/lane-change'
import { axlesOnPatch } from '../content/seasonal-crossing'
import { screenedCrossingText } from '../content/screened-crossing-text'
import { crossings, vanFront, vanScreensWalker, walkerOnFarPavement } from '../sim/crossing'
import { nightRoad } from '../sim/night-road'
import { ambulanceCleared } from '../sim/emergency-vehicle'
import { tramCleared } from '../sim/tram'
import { cycleTurn } from '../sim/cycle-turn'
import { leftTurn } from '../sim/left-turn'
import { turnLightCaption } from './exercises'
import { roundabout, roundaboutRoute } from '../sim/roundabout-road'
import { narrowRoad, parkingRoads, signedRoadFor } from '../content/road-scenarios'
import { narrowStreetText } from '../content/narrow-street-text'
import { narrowStreet, type NarrowStreetState } from '../sim/narrow-street'
import { drills, missingChecks } from '../sim/practice'
import { showStoppingComparison } from './stopping-comparison'
import { driverAssistsSource, stoppingDistanceSource } from '../content/braking-surfaces'

import { schoolZoneText } from '../content/school-zone-text'
import { nearChildren, postedLimit, schoolZone } from '../sim/school-zone'

const kmh = (speed:number) => (speed*3.6).toLocaleString('fi',{minimumFractionDigits:1,maximumFractionDigits:1})
const el = (id: string) => document.getElementById(id)!
const timeline = el('timeline') as HTMLInputElement
const play = el('play')
const camera = el('camera')
const jump = el('jump')
const source = el('source') as HTMLAnchorElement
const observations = el('observations') as HTMLSelectElement
const seconds = (tick: number, language: LessonLanguage = 'fi') => (tick / HZ).toLocaleString(language, {
  minimumFractionDigits: 1, maximumFractionDigits: 1,
}) + ' s'

type RetryEvent = (tick:number, title:string)=>void

// Keep a sub-five-metre gap below five in the displayed measurement as well.
const metres = (distance:number) => (Math.floor((distance+1e-9)*100)/100).toLocaleString('fi')

function junctionCaption(position: NonNullable<ReturnType<typeof parkingJunctionPosition>>) {
  if (position.side === 'in') return 'Auto risteysalueella'
  const where = position.side === 'before' ? 'ennen risteystä' : position.side === 'after' ? 'risteyksen jälkeen' : 'sivukadulla risteyksestä'
  return `${metres(position.distance)} m ${where}`
}

function crosswalkCaption(position: NonNullable<ReturnType<typeof parkingCrosswalkPosition>>) {
  if (position.side === 'on') return 'Auto suojatiellä'
  return `${metres(position.distance)} m ${position.side === 'before' ? 'ennen suojatietä' : 'suojatien jälkeen'}`
}

function schoolSpeed(metresPerSecond: number, language: LessonLanguage) {
  return schoolZoneText[language].speed + ' ' + (metresPerSecond * 3.6).toLocaleString(language,{maximumFractionDigits:1}) + ' km/h'
}

function narrowTraffic(frame:NarrowStreetState) {
  if (frame.yieldingAtSign) return frame.oncomingSpeed===0 ? 'waiting' : 'yielding'
  return frame.braking ? 'braking' : 'moving'
}

function trafficActSource(reference: string, language: LessonLanguage, ...additional:(string|undefined)[]) {
  const act = trafficActEditions[language]
  source.href = act.url
  source.hreflang = act.language
  const prefix = trafficAct.title + ', '
  const label = (ref:string) => ref.startsWith(prefix) ? act.title + ', ' + sectionLabel(ref.slice(prefix.length), language) : ref
  source.textContent = [reference,...additional].filter((s):s is string=>!!s).map(label).join(' · ')
}

export function feedback(final: Session, seek?: (tick: number) => void, savedReport?: ReturnType<typeof assess>, recording?:Recording, retry?:RetryEvent, language: LessonLanguage = 'fi') {
  const report = savedReport ?? assess(final, language)
  const copy = assessmentText[language]
  const city = cityReview[language]
  const rural = ruralReview[language]
  const risk = riskReview[language]
  el('feedback').lang = language
  const list = el('rule-events')
  list.replaceChildren()
  list.hidden = true
  source.removeAttribute('hreflang')
  source.hidden = final.world === 'course'
  showAssessment(report, !!seek, language, recording?.scenarioId)
  const brakingSpeed = final.world === 'course' && final.outcome === 'finished' && final.braking ? final.braking.startSpeed * 3.6 : undefined
  showStoppingComparison(brakingSpeed,language,recording)
  showAssistComparison(final.world === 'course' && final.assists ? recording : undefined)
  for (const entry of report.events) {
    const { tick } = entry
    const item = document.createElement('li')
    const title = document.createElement(seek ? 'button' : 'strong')
    title.textContent = seconds(tick, language) + ' · ' + entry.title
    if (seek) {
      title.className = 'secondary'
      title.addEventListener('click', () => seek(tick))
    }
    item.append(title, ruleDetail(entry, language))
    if (retry && recording && Number.isInteger(tick) && tick >= 0 && tick <= recording.inputs.length) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'secondary'
      button.textContent = copy.retry
      title.id = 'rule-event-' + list.childElementCount
      button.setAttribute('aria-describedby',title.id)
      button.addEventListener('click', () => retry(tick,entry.title))
      item.append(button)
    }
    list.append(item)
    list.hidden = false
  }
  if (final.world==='kamppi') {
    const lesson=stationLesson(language,final.scenarioId)
    const event=report.events[0]
    el('feedback-title').textContent=stationHint(final,language)
    el('feedback-body').textContent=lesson.place+' · '+Math.round(Math.abs(final.speed)*3.6)+' km/h'
    el('feedback-tip').textContent=event?.tip ?? lesson.review
    source.hidden=!event?.section.includes('§')
    if (!source.hidden) trafficActSource('Tieliikennelaki 729/2018, '+event.section,language)
    return
  }
  if (final.world === 'kallio') {
    const t = (final.route ? plannedText : kallioText)[language]
    el('feedback-title').textContent = kallioDrivingHint(final,language)
    el('feedback-body').textContent = (final.route ? routeLabel(final.route,language) : t.street)+' · '+Math.round(Math.abs(final.speed)*3.6)+' km/h'
    const crossing=final.walker || final.pedestrians?.some(p=>p.walker.started)
    const signalEvent=report.events.find(e=>e.section===signposted.rules.signal.section)
    const prohibited=final.events.findIndex(e=>e.rule==='turnBan')
    if (prohibited>=0) {
      const event=report.events[prohibited]
      el('feedback-tip').textContent=event.tip
      trafficActSource('Tieliikennelaki 729/2018, '+event.section,language)
      return
    }
    const incident=final.events.find(e=>e.rule==='cycleContact' || e.rule==='carContact') ??
      (final.outcome!=='collision' && final.events.find(e=>e.rule==='cycleNearMiss' || e.rule==='carNearMiss'))
    if (incident) {
      el('feedback-tip').textContent=report.events[final.events.indexOf(incident)].tip
      source.hidden=incident.rule==='cycleNearMiss'
      if (!source.hidden) trafficActSource('Tieliikennelaki 729/2018, '+(incident.rule==='cycleContact' ? '4 §' : '30 §'),language)
      return
    }
    const signalled=!!(signalEvent || final.turnSignals?.correct)
    const streetEvent=final.events.find(e=>e.rule==='lane') ?? final.events.find(e=>e.rule==='turnPosition' || (e.rule==='speed' && 'speedKmh' in e))
    if (streetEvent && !final.events.some(e=>e.rule==='contact' || e.rule==='nearMiss' || e.rule==='yield' || e.rule==='kerb')) {
      const event=report.events[final.events.indexOf(streetEvent)]
      el('feedback-tip').textContent=event.tip
      source.hidden=false
      trafficActSource('Tieliikennelaki 729/2018, '+(streetEvent.rule==='lane' ? '19 §' : event.section),language)
      return
    }
    el('feedback-tip').textContent = crossing ? kallioYieldText[language].cue : signalEvent?.tip ?? (signalled ? freeSignalText[language].strength : t.review)
    source.hidden = !crossing && !signalled
    if (crossing) {
      const signed=final.pedestrians?.some(p=>p.site.signId!==undefined && p.walker.started)
      trafficActSource('Tieliikennelaki 729/2018, 27 §',language,signed ? 'Tieliikennelaki 729/2018, 2 §' : undefined,signalled ? 'Tieliikennelaki 729/2018, 48 §' : undefined)
    } else if (signalled) trafficActSource('Tieliikennelaki 729/2018, 48 §',language)
    return
  }
  if (final.world === 'free-drive') {
    const copy = freeText[language]
    const impact = final.events.some(e=>e.rule==='cycleContact') ? residentialRule('turn','contact',cycleTurn.rules.contact,language).title :
      final.events.some(e=>e.rule==='walkerContact') ? residentialRule('crossing','contact',crossings.rules.contact,language).title : copy.contact
    const exercise=cyclePractice(final.scenarioId)
    const practice=exercise?.text[language]
    el('feedback-title').textContent = final.outcome === 'collision' ? impact : final.outcome === 'off-route' ? practice?.offRoute ?? copy.edge :
      final.outcome==='timeout' && practice ? practice.timeout : practice?.finished ?? copy.ended
    el('feedback-body').textContent = copy.distance+' · '+Math.round(final.distance)+' m'
    el('feedback-tip').textContent = final.cyclist?.entry ? unsignedCycleText[language].priority+' '+unsignedCycleText[language].tip : freeCue(final,language)
    source.hidden = !practice
    if (exercise) trafficActSource('Tieliikennelaki 729/2018, '+exercise.section,language)
    return
  }
  if (final.world === 'night-road') {
    if (final.animal) {
      const wildlife = nightDrivingText[language], rules = language === 'fi' ? nightRoad.rules : nightRules[language]
      const name = wildlife.names[final.animal.species]
      el('feedback-title').textContent = final.outcome === 'collision' ? rules.animalContact.title : final.outcome === 'timeout' ? risk.nightTimeout :
        final.events.length ? rules.animalMissed.title : wildlife.success
      el('feedback-body').textContent = final.spottedTick === null ? wildlife.noSighting : wildlife.sighting(name, seconds(final.spottedTick,language))
      el('feedback-tip').textContent = wildlife.review
      trafficActSource('Tieliikennelaki 729/2018, 5 §',language)
      return
    }
    el('feedback-title').textContent = final.outcome === 'timeout' ? risk.nightTimeout : final.events.length ? risk.nightHeading : risk.nightSuccess
    el('feedback-body').textContent = final.spottedTick === null ? risk.noSighting : risk.sighting(seconds(final.spottedTick,language))
    el('feedback-tip').textContent = risk.nightReview
    trafficActSource(nightRoad.source,language)
    return
  }
  const parked=final.world==='course'?final:final.world==='exam-road'?final.parking:null
  const examCopy = examRoadText[language]
  const distanceDriven = (metres:number) => examCopy.distance + ' ' + (metres/1000).toLocaleString(language,{maximumFractionDigits:2}) + ' km.'
  if (parked?.exit) {
    const exit = parked.exit
    el('feedback-title').textContent = exit.leftAt !== null ? examCopy.leftCar : final.outcome === 'danger' ? examCopy.blockedCyclist : examCopy.incompleteExit
    el('feedback-body').textContent = exit.events.length ? exit.events.map(e => {
      const rule = examCopy.exitRules[e.rule]
      return rule.title + '. ' + rule.tip
    }).join(' ') : exit.leftAt !== null ? examCopy.safeExit : examCopy.checkExit
    el('feedback-tip').textContent = final.world === 'exam-road' ? distanceDriven(final.distance) : ''
    const act = trafficActEditions[language]
    source.textContent = sectionLabel(exitConfig.source,language)
    source.href = act.language === 'fi' ? exitConfig.url : act.url
    source.hreflang = act.language
    source.hidden = false
    return
  }
  if (final.world === 'exam-road') {
    el('feedback-title').textContent = final.outcome === 'finished' ? examCopy.arrived : examCopy.interrupted
    el('feedback-body').textContent = distanceDriven(final.distance)
    el('feedback-tip').textContent = final.outcome === 'danger' ? examCopy.closePass : final.outcome === 'off-route' ? examCopy.stopInBay : ''
    const act = trafficActEditions[language]
    source.textContent = act.title
    source.href = act.url
    source.hreflang = act.language
    return
  }
  const rightIncident = final.world === 'street' && final.junction === 'right' ? rightJunctionIncident(final) : undefined
  if (final.world === 'street' && (final.junction !== 'right' || rightIncident?.rule === 'nearMiss')) {
    const clean = final.outcome === 'finished' && !final.events.length
    const empty = junctions[final.junction].checkBothSides && !final.traffic.length
    const junction = junctionFeedback[language]
    el('feedback-title').textContent = clean ? junction.success : junction.heading
    el('feedback-body').textContent = clean ? (empty ? junction.empty : final.stoppedAtLine ? junction.stopped : junction.gap)
      : final.outcome === 'timeout' ? junction.timeout : junction.review
    const text = junctionPractice[language]
    const emergency = final.traffic.some(a => a.ambulance)
    if (emergency) {
      if (clean) el('feedback-body').textContent = text.ambulanceClear
      el('feedback-tip').textContent = text.ambulanceTip
    }
    if (final.tram) {
      if (clean) el('feedback-body').textContent = text.tramClear
      el('feedback-tip').textContent = text.tramTip
    }
    if (final.turner) {
      if (clean) el('feedback-body').textContent = text.turnClear
      el('feedback-tip').textContent = text.turnTip
    }
    if (clean && junctions[final.junction].control === 'signals') {
      el('feedback-body').textContent = city.signalClear
    }
    if (clean && junctionWinter(final.junction)) {
      el('feedback-body').textContent = risk.winterClear
    }
    if (clean && junctions[final.junction].control === 'priority-road') {
      el('feedback-title').textContent = text.priorityTitle
      el('feedback-body').textContent = text.priorityClear
    }
    if (!final.turner && !final.tram && !emergency) el('feedback-tip').textContent = ''
    trafficActSource(junctions[final.junction].source, language)
    return
  }
  if (final.world === 'school') {
    const clean = final.outcome === 'finished' && !final.events.length
    const school = schoolZoneText[language]
    el('feedback-title').textContent = clean ? school.safe : school.heading
    el('feedback-body').textContent = clean ? school.success : final.outcome === 'timeout' ? school.timeout : school.review
    el('feedback-tip').textContent = ''
    trafficActSource(schoolZone.source, language)
    return
  }
  if (final.world === 'narrow-street') {
    const clean = final.outcome==='finished' && !final.events.length
    const copy=narrowStreetText[language]
    const sign=narrowRoad.meetings.get(final.scenarioId)?.player.code
    el('feedback-title').textContent=clean ? copy.success : copy.heading
    el('feedback-body').textContent=clean ? copy.clean[sign ?? 'unsigned'] : final.outcome==='timeout' ? copy.timeout : copy.review
    el('feedback-tip').textContent=''
    trafficActSource(narrowStreet.source+(sign ? ' sekä merkit B3 ja B4' : ''),language)
    return
  }
  if (final.world === 'roundabout') {
    const clean = final.outcome === 'finished' && !final.events.length
    const {exitNumber,target} = roundaboutRoute(final.scenarioId)
    const ring = residentialReview[language]
    el('feedback-title').textContent = clean ? ring.ringSuccess : ring.ringHeading
    el('feedback-body').textContent = clean ? ring.ringClear(exitNumber,target.outgoing.street.name)
      : final.outcome === 'timeout' ? ring.ringTimeout : ring.ringReview
    if(final.dual) {
      el('feedback-body').textContent=clean ? ring.dualClear : ring.dualReview
    }
    el('feedback-tip').textContent = ''
    trafficActSource(final.dual ? 'Tieliikennelaki 729/2018, 35 ja 48 §' : roundabout.source, language)
    return
  }
  if (final.world === 'left-turn') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? city.turnSuccess : city.turnHeading
    el('feedback-body').textContent = clean ? (final.signalOffsetSeconds===undefined ? city.turnGap : city.turnClear)
      : final.outcome === 'timeout' ? city.turnTimeout : city.turnReview
    el('feedback-tip').textContent = ''
    trafficActSource(leftTurn.source,language,final.signalOffsetSeconds !== undefined ? leftTurn.signalSource : undefined)
    return
  }
  if (final.world === 'cycle-turn') {
    const clean = final.outcome === 'finished' && !final.events.length
    const turn = residentialReview[language]
    const scooter = final.riderKind === 'scooter'
    el('feedback-title').textContent = clean ? turn.turnSuccess : turn.turnHeading
    el('feedback-body').textContent = clean ? turn.turnClear(scooter) : final.outcome === 'timeout' ? turn.turnTimeout : turn.turnReview(scooter)
    el('feedback-tip').textContent = ''
    trafficActSource(scooter ? 'Tieliikennelaki 729/2018, 24 ja 52 §' : cycleTurn.source, language)
    return
  }
  if (final.world === 'crossing') {
    const clean = final.outcome === 'finished' && !final.events.length
    const crossing = residentialReview[language]
    el('feedback-title').textContent = clean ? crossing.crossingSuccess : crossing.crossingHeading
    el('feedback-body').textContent = clean ? (final.stoppedBeside ? crossing.stopped : crossing.clear)
      : final.outcome === 'timeout' ? crossing.crossingTimeout : crossing.crossingReview
    el('feedback-tip').textContent = final.runStartedAt != null
      ? crossingPracticeText[language].childReview : ''
    if (crossings.scenarios[final.crossing].stoppedVan) el('feedback-tip').textContent = screenedCrossingText[language].review
    if (final.season) el('feedback-tip').textContent = crossingPracticeText[language].surfaceReview
    trafficActSource(final.glass ? 'Tieliikennelaki 729/2018, 5 ja 27 §'
      : final.runStartedAt !== undefined ? 'Tieliikennelaki 729/2018, 27 ja 29 §' : crossings.source, language)
    return
  }
  if (final.world === 'rural-tour' && final.thaw) {
    el('feedback-title').textContent=final.outcome==='finished' ? 'Kelirikko-osuus ajettu' : 'Ajo Soratiellä keskeytyi'
    el('feedback-body').textContent=thawRoad.patches.map((p,index)=>{
      const entry=final.thaw!.entries.find(e=>e.index===index)
      const result=entry ? kmh(entry.speed)+' km/h · '+thawWheelNames(entry.wheelMask) : final.distance>p.at+p.halfLength+2.2 ? 'ohitit kantavalta kohdalta' : 'kohta jäi ajamatta'
      return p.name+' · '+result+'.'
    }).join(' ')
    el('feedback-tip').textContent='Harjoituksen tavoite pehmeällä kohdalla on enintään '+thawRoad.targetKmh+' km/h. Tarkista ajolinja ja nopeus uusinnasta.'
    source.href=thawRoad.reading.url
    source.textContent=thawRoad.reading.title
    return
  }
  if (final.world === 'rural-tour' && final.economy) {
    const {minSpeed,maxSpeed,cycles,limitEntry}=final.economy
    el('feedback-title').textContent=final.outcome==='finished' ? 'Saavuit Kylätielle' : 'Ajo Kylätielle keskeytyi'
    el('feedback-body').textContent='Nopeus vapaalla suoralla vaihteli välillä '+kmh(minSpeed)+'–'+kmh(maxSpeed)+' km/h. Jarrutuksia, joiden jälkeen kiihdytit takaisin aiempaan vauhtiin, oli '+cycles+'.'
    el('feedback-tip').textContent=limitEntry ? 'Nopeus 40-merkin kohdalla oli '+kmh(limitEntry.speed)+' km/h. Voit tarkistaa hetken uusinnasta.' : 'Et vielä saavuttanut 40-merkkiä.'
    const {reading}=ruralTour.scenarios.economy.economy
    source.href=reading.url
    source.textContent=reading.title
    return
  }
  if (final.world === 'rural-tour') {
    const copy=examRoadText[language]
    el('feedback-title').textContent=final.outcome==='finished' ? copy.ruralFinish : copy.ruralStop
    el('feedback-body').textContent=copy.ruralDriven+' '+(final.distance/1000).toLocaleString(language,{maximumFractionDigits:1})+' km.'
    el('feedback-tip').textContent=''
    source.hidden=true
    return
  }
  if (final.world === 'signposted') {
    const road=signedRoadFor(final), file=final.detour ? detour : signposted
    el('feedback-title').textContent = final.outcome==='finished'
      ? (final.detour ? rural.detourArrival : rural.arrival)
      : (final.detour ? rural.detourHeading : rural.routeHeading)
    const body=el('feedback-body')
    const cues = ruralCueText[language]
    body.textContent = cues.destination(final.destination)
    for (const d of final.decisions) {
      const choice=road.boards[d.board].choices.find(c=>c.lane.to.id===d.to)!
      const label = rural.junction(d.board+1) + ': ' + choice.destinations.join(' / ') + ' ' + cues.directions[choice.direction]
      body.append(' ')
      if (seek) {
        const button=document.createElement('button')
        button.className='secondary'
        button.textContent=label
        button.addEventListener('click',()=>seek(d.tick))
        body.append(button)
      } else body.append(label+'.')
    }
    const missed=missedRouteSign(final)
    el('feedback-tip').textContent = missed ? rural.signedExit(missed.number,final.destination,cues.directions[missed.direction])
      : final.outcome==='timeout' ? rural.routeTimeout : ''
    trafficActSource(file.source,language)
    return
  }
  if (final.world === 'overtaking') {
    const clean = final.outcome==='finished' && !final.events.length
    el('feedback-title').textContent = clean ? (final.solid ? rural.meetSuccess : rural.passSuccess) : rural.passHeading
    el('feedback-body').textContent = clean ? (final.solid ? rural.meetClear : rural.passClear)
      : !final.solid && !final.events.length && !final.passed ? rural.noPass
      : final.outcome==='timeout' ? rural.timeout : rural.passReview
    el('feedback-tip').textContent = ''
    if (final.hardBrake) {
      el('feedback-title').textContent = clean ? 'Turvaväli säilyi jarrutuksessa' : 'Äkkijarrutuksen palaute'
      el('feedback-body').textContent = clean ? 'Sovitit nopeutesi edellä ajavan pysähtymiseen ja jatkoit turvallisella etäisyydellä.'
        : final.outcome === 'collision' ? 'Ajoneuvot osuivat toisiinsa. Tarkista uusinnasta autojen väli ja ajonopeutesi ennen tapahtumaa.'
        : 'Tarkastele ajolinjaa, nopeutta ja etäisyyttä edellä ajavaan uusinnasta.'
      if (final.gapAtBrake !== undefined) el('feedback-tip').textContent = 'Puskurien väli edellä ajavan jarrutuksen alkaessa oli ' +
        final.gapAtBrake.toLocaleString('fi-FI', {maximumFractionDigits:1}) + ' m.'
    }
    const d = final.distraction
    if (d) {
      const fatigue = d.kind==='fatigue'
      el('feedback-title').textContent = clean ? (fatigue ? 'Pysähdyit lepäämään' : 'Huomio säilyi liikenteessä') : 'Ajovireen ja tarkkaavaisuuden palaute'
      el('feedback-body').textContent = fatigue ? (final.outcome==='finished' ? 'Pysäköit auton pois ajoradalta levähdyspaikalle.' :
        final.outcome==='danger' ? 'Ohitit levähdyspaikan, vaikka vireystilasi oli heikentynyt.' : 'Levähdyspaikalle pysäköinti jäi kesken.') :
        d.engagedAt!==null ? 'Katse oli poissa tiestä '+seconds(d.awayTicks)+'. Auto kulki sillä aikaa '+d.awayMetres.toLocaleString('fi',{maximumFractionDigits:1})+' m.' :
        final.tick<d.cueTick ? 'Ajo päättyi ennen häiriötilannetta.' : 'Jätit '+(d.kind==='phone'?'viestin':'kutsun')+' lukemisen myöhemmäksi.'
      if (fatigue) el('feedback-tip').textContent = 'Keskeytä ajo, kun ajovireys ei enää riitä. Jatka vasta levänneenä.'
      trafficActSource('Tieliikennelaki 729/2018, '+(fatigue ? '17 ja 48 §' : d.kind==='phone' ? '98 §' : '3 §'),language)
    } else trafficActSource(overtaking.source,language)
    return
  }
  if (final.world === 'motorway') {
    const first = report.events[0]
    el('feedback-title').textContent = first?.title ?? (final.outcome==='finished' ? rural.motorwaySuccess : rural.motorwayIncomplete)
    el('feedback-body').textContent = first?.tip ?? (final.outcome==='finished' ? rural.motorwayClear : rural.motorwayReview)
    el('feedback-tip').textContent = ''
    trafficActSource(motorway.source,language)
    return
  }
  if (final.world === 'rural-entry') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? rural.entrySuccess : rural.entryHeading
    el('feedback-body').textContent = clean ? rural.entryClear : final.outcome === 'timeout' ? rural.timeout : rural.entryReview
    el('feedback-tip').textContent = final.events.some(e=>e.rule==='yield') ? rural.entryYield : ''
    trafficActSource(ruralEntry.source,language)
    return
  }
  if (final.world === 'parking') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? city.parkSuccess : city.parkHeading
    el('feedback-body').textContent = clean ? city.parkClear
      : final.outcome === 'timeout' ? city.parkTimeout : city.parkReview
    el('feedback-tip').textContent = ''
    trafficActSource(parking.source,language)
    const signed = parkingRoads.get(final.scenarioId)!.signedCurb
    if (signed) {
      const passenger = signed.task === 'passenger'
      if (passenger) el('feedback-title').textContent = clean ? 'Matkustaja jätettiin turvallisesti' : 'Matkustajan jättämisen palaute'
      if (final.gear === 'P') {
        const sign = parkingSignAt(final)
        el('feedback-body').textContent = sign ? `Valitun paikan kohdalla vaikutti ${sign} · ${signNames[sign]}.` : 'Valittu paikka jäi tehtävän merkityn katuosuuden ulkopuolelle.'
      }
      el('feedback-tip').textContent = passenger ? 'C37 kieltää tässä matkustajan jättämisen. C38:n kohdalla matkustaja saa poistua kyydistä lyhyen pysähdyksen aikana.'
        : 'Kaupassa käynti on pysäköintiä. E2-merkillä osoitetun paikan alussa edeltävä pysäköintikielto päättyy.'
      source.textContent = 'Tieliikennelaki 2 § ja liite 3.3, merkit C37 ja C38'
    }
    if (final.disc?.arrival !== undefined) {
      const {arrival,shown} = final.disc
      const display = typeof shown === 'number' ? 'Kiekossa oli '+discClockTime(shown)+'.' : 'Alkamisaikaa ei ilmoitettu.'
      el('feedback-body').textContent = `Saavuit klo ${discClockTime(arrival)}. ${display}`
      const rounded = roundedDiscMinute(arrival)
      el('feedback-tip').textContent = `Voit merkitä saapumisajan tai seuraavan tasa- tai puolitunnin (${discClockTime(rounded)}). Kilven 30 minuuttia päättyvät tässä klo ${discClockTime(rounded+30)}.`
      source.textContent = 'Tieliikennelaki 40 § ja liite 3.8, H19'
    }
    const crossing = parkingCrosswalkPosition(final)
    const junction = parkingJunctionPosition(final)
    if (junction) {
      if (final.gear === 'P') el('feedback-body').textContent = junction.side === 'in' ? 'Auton kori ulottui risteysalueelle.' :
        `Auton lähin kohta oli ${junctionCaption(junction)}.`
      el('feedback-tip').textContent = 'Uusinnan keltaiset viivat jatkavat sivukadun ajoradan reunoja. Turkoosit katkoviivat ovat viiden metrin päässä. Jätä koko auto vähintään viiden metrin päähän risteyksestä kummallakin puolella.'
      source.textContent = 'Tieliikennelaki 37 §, 2 momentin 2 kohta'
    }
    if (crossing) {
      if (final.gear === 'P') {
        el('feedback-body').textContent = crossing.side === 'on' ? 'Pysäköidyn auton kori ulottui suojatielle.' :
          `Pysäköidyn auton lähin kohta oli ${crosswalkCaption(crossing)}.`
      }
      el('feedback-tip').textContent = 'Tässä tehtävässä paikka valitaan ennen suojatietä. Jätä auton lähimmästä kohdasta vähintään viisi metriä ensimmäisen raidan reunaan.'
      source.textContent = 'Tieliikennelaki 37 §, 2 momentin 1 kohta'
    }
    return
  }
  if(final.world==='shared-street') {
    const variant=Object.values(sharedStreet.scenarios).find(v=>v.id===final.scenarioId)!
    const clean=final.outcome==='finished' && !final.events.length
    const text=sharedStreetText[language]
    const goals=language==='fi' ? variant.goals : residentialStrengths[language][final.scenarioId]
    el('feedback-title').textContent=variant.name+' · '+(clean ? text.success : text.feedback)
    el('feedback-body').textContent=clean ? goals?.['Muiden huomioiminen'] ?? text.success : text.review
    el('feedback-tip').textContent=recording?.authored?.brief ?? (language==='fi' ? variant.brief : translatedTask(final.scenarioId,language)!.brief)
    trafficActSource(sharedStreet.source+', '+({E24:'43',E26:'44',E28:'45'}[final.sign])+' §',language)
    return
  }
  if (final.world === 'roadworks' || final.world === 'railway') {
    const clean = final.outcome === 'finished' && !final.events.length
    const text = final.world === 'roadworks' ? roadworksText[language] : railwayText[language]
    el('feedback-title').textContent = clean ? text.success : text.heading
    el('feedback-body').textContent = clean ? text.clean :
      final.world === 'railway' && !final.train ? railwayText[language].reviewClear : text.review
    el('feedback-tip').textContent = text.tip
    trafficActSource(final.world === 'roadworks' ? roadworks.source : railway.source,language)
    return
  }
  if (final.world === 'bus-stop') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? city.busSuccess : city.busHeading
    el('feedback-body').textContent = clean ? city.busClear
      : city.busReview
    el('feedback-tip').textContent = ''
    trafficActSource(busStop.source,language)
    return
  }
  if (final.world === 'lane-change') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? city.laneSuccess : city.laneHeading
    el('feedback-body').textContent = clean ? city.laneClear
      : city.laneReview
    el('feedback-tip').textContent = ''
    trafficActSource(laneChange.source,language)
    if (final.rearAmbulance) {
      el('feedback-title').textContent = clean ? city.lane.ambulanceClear : city.lane.ambulanceHeading
      el('feedback-tip').textContent = city.lane.ambulanceTip
      trafficActSource('Tieliikennelaki 729/2018, 10, 35 ja 48 §',language)
    }
    if (final.zipper) {
      el('feedback-title').textContent = clean ? city.lane.zipperClear : city.lane.zipperHeading
      el('feedback-tip').textContent = city.lane.zipperTip
      trafficActSource('Tieliikennelaki 729/2018, 20, 35 ja 48 § sekä liite 3.5, E30',language)
    }
    if (final.busLane) {
      el('feedback-title').textContent = clean ? city.lane.busLaneClear : city.lane.busLaneHeading
      el('feedback-tip').textContent = city.lane.busLaneTip
      trafficActSource('Tieliikennelaki 729/2018, 20, 35 ja 48 § sekä liite 3.5, E9 ja E10',language)
    }
    return
  }
  if (final.world === 'departure') {
    const clean = final.outcome === 'finished' && !final.events.length
    const copy=curbDepartureText[language]
    el('feedback-title').textContent = clean ? copy.success : copy.heading
    el('feedback-body').textContent = clean ? copy.clear : final.exit === 'kerb' ? copy.kerb : final.exit === 'wrong-lane' ? copy.wrongLane
      : final.outcome === 'timeout' ? copy.timeout : copy.review
    el('feedback-tip').textContent = final.exit ? copy.exitTip : ''
    trafficActSource(departure.source,language)
    return
  }
  if (final.world === 'course') {
    if (final.drill !== 'combined') {
      const success = final.outcome === 'finished' && final.eventTick === null
      el('feedback-title').textContent = success ? copy.success : copy.again
      const body = el('feedback-body')
      const manualCopy = manualReview[language]
      const task = drills[final.variant]
      const lesson = language !== 'fi' && 'lesson' in task ? lessons.find(row => row.number === task.lesson.number) : undefined
      const manualSummary = final.manual && language !== 'fi' ? handlingStrengths[language][final.variant]?.['Ajoneuvon käsittely'] : undefined
      const summary = language === 'fi' ? task.summary : manualSummary ?? riskCourseSummaries[language][final.variant] ?? (lesson ? lessonOverview(lesson,language).summary : task.summary)
      body.textContent = success ? summary : final.outcome === 'timeout' ? copy.timeout :
        final.contact === 'cone' ? copy.cone : final.contact === 'edge' ? copy.edge :
        final.drill === 'inspection' ? copy.missing + ' · ' + missingChecks(final.cabin).map(item => copy.checks[item]).join(', ') :
        final.manual?.shift ? manualCopy.shiftReport(final.manual.shift.engagedAt.length) :
        final.manual?.hill ? manualCopy.hillReport :
        final.manual ? manualCopy.launchReport(final.manual.stalls.length) :
        final.cornerRun ? risk.cornerReview :
        final.drill === 'steering' || final.drill === 'avoidance' ? copy.gates : copy.reverse
      el('feedback-tip').textContent = success ? '' : guidedTaskText(task, language).brief
      if (final.manual?.hill) el('feedback-tip').textContent = manualCopy.hillStats(
        final.manual.hill.maxRollback.toLocaleString(language, { maximumFractionDigits: 2 }), final.manual.stalls.length)
      if(final.cabin.technical) {
        const labels=inspectionText[language]
        const notes=final.cabin.technical.map(check=>{
          const part=inspectionPart(check.topic,language)
          if(!check.answer) return part.name+' · '+labels.incomplete
          const observed=inspectionReading(check,language)
          return part.name+' · '+observed+' '+(check.fault?part.remedy:labels.sound)
        })
        const missing=missingChecks(final.cabin)
        body.textContent=[...notes,...(missing.length?[labels.missing(missing.map(item=>copy.checks[item]).join(', '))]:[])].join(' ')
        el('feedback-tip').textContent=''
        source.textContent=labels.source
        source.hreflang='fi'
        source.href=inspectionSource
        source.hidden=false
      }
      if (final.cornerRun?.entry) el('feedback-tip').textContent = risk.entrySpeed(final.cornerRun.entry.speedKmh.toLocaleString(language,{maximumFractionDigits:1}))
      if (final.cornerRun?.ruts?.firstChange != null) el('feedback-tip').textContent +=
        ' ' + risk.rutTime(seconds(final.cornerRun.ruts.firstChange,language))
      if (final.drill === 'avoidance') {
        const first = final.avoidanceStart
        el('feedback-tip').textContent = first
          ? risk.firstSteer(Math.round(first.speedKmh),first.distance.toLocaleString(language,{maximumFractionDigits:1}))
          : risk.noSteer
      }
      if (final.assists) {
        source.hidden = false
        source.textContent = driverAssistsSource.title
        source.href = driverAssistsSource.url
      }
      const run = final.braking
      if (run && success) {
        const decimal = (n:number) => n.toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})
        body.textContent = summary + ' ' + risk.measuredBrake(decimal(run.beforeBrake),decimal(run.startSpeed*3.6),decimal(run.afterBrake))
        el('feedback-tip').textContent = risk.brakeTip
        source.textContent = risk.brakeSource
        source.hreflang = 'fi'
        source.href = stoppingDistanceSource.url
        source.hidden = false
      }
      return
    }
    el('feedback-title').textContent = final.outcome === 'finished' ? 'Pysäköinti onnistui' : 'Harjoitus jäi kesken'
    el('feedback-body').textContent = final.contact === 'cone' ? 'Auto osui kartioon.' :
      final.contact === 'edge' ? 'Auto osui radan reunaan.' : final.outcome === 'finished'
      ? drills[final.variant].summary
      : 'Harjoituksen ajoaika päättyi.'
    el('feedback-tip').textContent = final.contact ? 'Tarkista uusinnasta auton asento. Kokeile samaa kohtaa pienemmällä nopeudella.' : ''
    return
  }
  const completed = final.outcome === 'finished'
  const junction = junctionFeedback[language]
  el('feedback-title').textContent = rightIncident ? junction.rightTitle : completed ? junction.rightSuccess : junction.incomplete
  el('feedback-body').textContent = rightIncident
    ? `${seconds(rightIncident.tick, language)} · ${final.outcome === 'collision' ? junction.collision : junction.rightExplanation}`
    : completed ? junction.rightClear : junction.waitRight
  el('feedback-tip').textContent = rightIncident ? junction.rightGuidance :
    final.events.some(event => event.rule === 'scan') ? junction.rules.scan.tip : ''
  trafficActSource(yieldRight.source, language)
}

export function createReview(redraw: () => void, activateAudio: () => void, horn: (pressed: boolean) => void, siren: (state?: Session) => void) {
  let playback: ReplayFrames | undefined
  const frameAt = (index: number) => playback!.at(index)!
  const lastIndex = () => playback!.length - 1
  let recording: Recording
  let assessment: ReturnType<typeof assess>
  let position = 0
  let replayLanguage: LessonLanguage = 'fi'
  let kallioChecks:Map<number,string>|undefined
  let entryChecks:ReturnType<typeof ruralEntryReplay>|undefined
  const stationChecks=new Map<number,string>()
  const stationPasses=new Map<number,string>()
  let playing = false
  let driver = false

  function update(passedHorn = false) {
    const index = Math.floor(position)
    timeline.value = String(index)
    const frame = frameAt(index)
    horn(playing && (!!frame.horn || passedHorn))
    siren(playing ? frame : undefined)
    const ruts = frame.world === 'course' && frame.cornerRun?.ruts
    el('timestamp').textContent = seconds(index,replayLanguage) + ' / ' + seconds(lastIndex(),replayLanguage) + (ruts ? ' · ' + riskCueText[replayLanguage].ruts(ruts.onFloor) : '')
    if (frame.world==='kamppi') {
      const clearance=stationPasses.get(index)
      const gap=!clearance && frame.traffic && stationGap(frame,frame.traffic)
      const cue=frame.crossedLight===undefined ? stationHint(frame,replayLanguage) : stationCrossing(frame.crossedLight,frame.tick,replayLanguage,frame.pedestrians)
      const moment=stationChecks.get(index)
      el('timestamp').textContent+=' · '+cue+(moment && !cue.includes(moment) ? ' · '+moment : '')+
        (clearance ? ' · '+clearance : gap ? ' · '+queueDistance(gap,replayLanguage) : '')
    }
    if (frame.world==='kallio') {
      const moment=kallioChecks?.get(index)
      const hint=kallioDrivingHint(frame,replayLanguage)
      el('timestamp').textContent += ' · '+hint+(moment && !hint.endsWith(moment) ? ' · '+moment : '')
    }
    if (frame.world === 'rural-entry') {
      const moment=entryChecks?.labels.get(index)
      el('timestamp').textContent += ' · '+Math.round(frame.speed*3.6)+' km/h'+(moment ? ' · '+moment : '')
    }
    if (frame.world === 'motorway') {
      const copy=ruralReview[replayLanguage], upcoming=upcomingMotorwayLimit(frame)
      el('timestamp').textContent += ' · '+copy.currentLimit(motorwayLimit(frame))+(upcoming ? ' · '+copy.limitAhead(upcoming) : '')
    }
    if (frame.world === 'school') {
      const school = schoolZoneText[replayLanguage]
      el('timestamp').textContent += ' · ' + schoolSpeed(frame.speed, replayLanguage) + ' · ' + school.sign + ' ' + postedLimit(frame.z) + ' km/h'
      if (nearChildren(frame.z, frame.children)) el('timestamp').textContent += ' · ' + school.target + ' ' + schoolZone.triggers.cautionSpeed + ' km/h'
    }
    if (frame.world === 'course' && frame.assists && assistActivity(frame.assists)) el('timestamp').textContent += ' · '+assistActivity(frame.assists)
    if (frame.world === 'night-road') el('timestamp').textContent += ' · ' + (frame.highBeam ? riskCueText[replayLanguage].high : riskCueText[replayLanguage].low)
    if(frame.world==='rural-tour' && frame.thaw) {
      const t=frame.thaw
      el('timestamp').textContent+=' · '+(t.patch===null ? 'Kantava sora' : thawRoad.patches[t.patch].name+' · '+thawWheelNames(t.wheelMask))+' · '+kmh(frame.speed)+' km/h'
    }
    if (frame.world === 'crossing' && crossings.scenarios[frame.crossing].stoppedVan) {
      const copy = screenedCrossingText[replayLanguage]
      el('timestamp').textContent += ' · ' + (walkerOnFarPavement(frame) ? copy.pavement : vanScreensWalker(frame) ? copy.blocked : copy.visible)
    }
    if (frame.world === 'crossing' && frame.season) {
      const wheels = 2 * axlesOnPatch(frame.season,frame.z)
      const text=crossingPracticeText[replayLanguage]
      const surface=replayLanguage==='fi' ? text[frame.season]+' '+text.wheels+': ' : text[frame.season]+' · '+text.wheels+' '
      el('timestamp').textContent += ' · '+surface+wheels+'/4 · '+kmh(frame.speed)+' km/h'
    }
    if (frame.world === 'roadworks') {
      const text=roadworksText[replayLanguage]
      el('timestamp').textContent += ' · '+(frame.released ? text.permission : text.stop)+' · '+workLimit(frame)+' km/h'
    }
    if (frame.world === 'railway') {
      el('timestamp').textContent += ' · '+railwayText[replayLanguage].phase[trainPhase(frame.train)]
    }
    if (frame.world==='narrow-street') {
      const sign=narrowRoad.meetings.get(frame.scenarioId)?.player.code
      el('timestamp').textContent+=' · '+(sign ? sign+' · ' : '')+narrowStreetText[replayLanguage].traffic[narrowTraffic(frame)]
    }
    if (frame.world==='departure') {
      const copy=curbDepartureText[replayLanguage]
      el('timestamp').textContent += ' · '+copy.position[departureTrafficPosition(frame)]+(frame.trafficBraking ? ' · '+copy.braking : '')
    }
    if (frame.world === 'bus-stop') {
      const bus=cityReview[replayLanguage].bus
      el('timestamp').textContent += ' · '+bus.phases[frame.phase]+(frame.waiting ? ' · '+bus.waiting : '')
    }
    if (frame.world === 'lane-change' && frame.rearAmbulance) {
      const a = frame.rearAmbulance
      const lane=cityReview[replayLanguage].lane
      el('timestamp').textContent += ' · ' + (a.passedAt !== null ? lane.passed : a.braking ? lane.braking : lane.approaching)
    }
    if (frame.world === 'lane-change' && frame.zipper) {
      const firstAhead = frame.z > frame.trafficZ
      const followerBehind = frame.z < frame.zipper.followerZ
      const lane=cityReview[replayLanguage].lane
      el('timestamp').textContent += ' · E30 · ' + (firstAhead && followerBehind ? lane.between : firstAhead ? lane.behind : lane.ahead)
    }
    if (frame.world === 'lane-change' && frame.busLane) {
      const stage = busLaneStage(frame)
      const lane=cityReview[replayLanguage].lane
      el('timestamp').textContent += ' · ' + (stage === 'before' ? lane.beforeBus : stage === 'after' ? lane.afterBus : lane.activeBus)
    }
    if (frame.world === 'parking') {
      const crossing = parkingCrosswalkPosition(frame)
      const junction = parkingJunctionPosition(frame)
      if (junction) el('timestamp').textContent += ' · ' + junctionCaption(junction)
      if (crossing) el('timestamp').textContent += ' · ' + crosswalkCaption(crossing)
      const sign = parkingSignAt(frame)
      if (sign) el('timestamp').textContent += ' · ' + sign + ' ' + signNames[sign]
      if (frame.disc?.arrival !== undefined) {
        el('timestamp').textContent += ' · Saapuminen '+discClockTime(frame.disc.arrival)
        if (frame.disc.shown !== undefined) el('timestamp').textContent += frame.disc.shown === 'none' ? ' · Ei kiekkoa' : ' · Kiekko '+discClockTime(frame.disc.shown)
      }
    }
    const lights = frame.world === 'street' && lightsAt(frame.junction, frame.tick)
    if (lights) {
      const copy = cityCueText[replayLanguage]
      el('timestamp').textContent += ' · ' + copy.signal + ' · ' + copy.lights[lights.player]
    }
    if (frame.world === 'left-turn' && frame.signalOffsetSeconds !== undefined) el('timestamp').textContent += ' · ' + turnLightCaption(frame,replayLanguage)
    const reviewCopy = assessmentText[replayLanguage]
    play.textContent = playing ? reviewCopy.pause : reviewCopy.play
    camera.textContent = driver ? reviewCopy.overhead : reviewCopy.cockpit
    redraw()
  }
  timeline.addEventListener('input', () => {
    playing = false
    position = timeline.valueAsNumber
    update()
  })
  play.addEventListener('click', () => {
    if (position >= lastIndex()) position = 0
    playing = !playing
    if (playing) activateAudio()
    update()
  })
  camera.addEventListener('click', () => {
    driver = !driver
    update()
  })
  jump.addEventListener('click', () => {
    const end = playback!.last
    position = (end.world === 'course' ? end.cornerRun?.entry?.tick ?? end.avoidanceStart?.tick : null) ?? end.eventTick ?? (end.world === 'course' ? end.braking?.startTick : null) ?? 0
    playing = false
    update()
  })
  el('rut-change').addEventListener('click', () => {
    const end = playback!.last
    const tick = end.world === 'course' ? end.cornerRun?.ruts?.firstChange : null
    if (tick == null) return
    position = tick
    playing = false
    update()
  })
  observations.addEventListener('change', () => {
    if (observations.value === '') return
    position = Number(observations.value)
    playing = false
    driver = !stationPasses.has(position) && !entryChecks?.overhead.has(position)
    observations.selectedIndex = 0
    update()
  })
  return {
    open(record: Recording, atTick?: number, savedReport?: ReturnType<typeof assess>, retry?:RetryEvent, language: LessonLanguage = 'fi') {
      replayLanguage = language
      // Analyse every tick once, then keep only keyframes for playback.
      const frames = reconstruct(record)
      const end = frames[frames.length - 1]
      recording = record
      assessment = savedReport ?? assess(end)
      const copy = assessmentText[language]
      const toolbar = el('replay-tools')
      toolbar.lang = language
      toolbar.setAttribute('aria-label', copy.replayControls)
      timeline.labels![0].textContent = copy.timeline
      el('own-car-label').textContent = copy.ownCar
      const checks = observationLog(frames).map(({tick,gaze}) => ({tick,label:cockpitGaze[language][gaze]}))
      observations.labels![0].textContent=end.world==='course' && end.cabin.technical ? inspectionText[language].observations : copy.gaze
      if (end.world === 'course' && end.manual) {
        const manualCopy = manualReview[language]
        observations.labels![0].textContent = manualCopy.observations
        if (end.manual.hill?.rollbackTick != null) checks.push({tick:end.manual.hill.rollbackTick, label:manualCopy.rollback})
        for (const [index, frame] of frames.entries()) {
          const prior = frames[index - 1]
          if (frame.world !== 'course' || !frame.manual || prior?.world !== 'course' || !prior.manual) continue
          if (frame.manual.shift && (frame.gear !== prior.gear || frame.manual.shift.selected !== prior.manual.shift?.selected))
            checks.push({tick:frame.tick, label:frame.gear === 'N' ? manualCopy.neutral : manualCopy.selected(frame.manual.shift.selected)})
          if (frame.manual.shift && frame.manual.shift.engagedAt.at(-1) === frame.tick)
            checks.push({tick:frame.tick, label:manualCopy.engaged(frame.manual.shift.selected)})
          if (!frame.manual.shift && frame.gear !== prior.gear) checks.push({tick:frame.tick, label:frame.gear === 'N' ? manualCopy.neutral : manualCopy.first})
          if (frame.manual.running !== prior.manual.running) checks.push({tick:frame.tick,
            label:frame.manual.running ? manualCopy.restarted : manualCopy.stall})
          if (frame.manual.launched && !prior.manual.launched) checks.push({tick:frame.tick, label:manualCopy.released})
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'school') {
        const school = schoolZoneText[language]
        observations.labels![0].textContent = school.observations
        for (let i=1; i<frames.length; i++) {
          const previous = frames[i-1], frame = frames[i]
          if (previous.world !== 'school' || frame.world !== 'school') continue
          const limit = postedLimit(frame.z), near = nearChildren(frame.z, frame.children)
          const speed = ' · ' + schoolSpeed(frame.speed, language)
          if (postedLimit(previous.z) !== limit) checks.push({tick:frame.tick, label:school.sign + ' ' + limit + ' km/h' + speed})
          if (near !== nearChildren(previous.z, previous.children)) {
            const label = near ? school.approachingChildren + ' · ' + school.target + ' ' + schoolZone.triggers.cautionSpeed + ' km/h' : school.clear
            checks.push({tick:frame.tick, label:label + speed})
          }
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world==='narrow-street') {
        const copy=narrowStreetText[language]
        observations.labels![0].textContent=copy.observations
        for (let i=1;i<frames.length;i++) {
          const frame=frames[i], previous=frames[i-1]
          if (frame.world!=='narrow-street' || previous.world!=='narrow-street') continue
          if (frame.movedOut && !previous.movedOut) checks.push({tick:frame.tick,label:copy.moved})
          if (frame.returning && !previous.returning) checks.push({tick:frame.tick,label:copy.returned})
          const traffic=narrowTraffic(frame)
          if (traffic!==narrowTraffic(previous)) checks.push({tick:frame.tick,label:copy.traffic[traffic]})
        }
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world==='departure') {
        const copy=curbDepartureText[language]
        observations.labels![0].textContent=copy.observations
        if (end.movingSince!==null) checks.push({tick:end.movingSince,label:copy.moved})
        let previousPosition:ReturnType<typeof departureTrafficPosition> | undefined
        let braking=false
        for (const frame of frames) {
          if (frame.world!=='departure') continue
          const position=departureTrafficPosition(frame)
          if (previousPosition && previousPosition!==position) checks.push({tick:frame.tick,label:copy.position[position]})
          if (frame.trafficBraking && !braking) checks.push({tick:frame.tick,label:copy.braking})
          previousPosition=position
          braking=frame.trafficBraking
        }
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world==='bus-stop') {
        const bus=cityReview[language].bus
        observations.labels![0].textContent=bus.observations
        let wasWaiting=false
        for (const frame of frames) {
          if (frame.world!=='bus-stop') continue
          if (frame.tick===frame.phaseTick) checks.push({tick:frame.tick,label:bus.phases[frame.phase]})
          if (frame.waiting && !wasWaiting) checks.push({tick:frame.tick,label:bus.waiting})
          wasWaiting=frame.waiting
        }
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if(end.world==='roundabout' && end.dual) {
        const ring = residentialReview[language]
        observations.labels![0].textContent=ring.laneObservations
        for(const frame of frames) {
          if(frame.world!=='roundabout' || !frame.dual) continue
          if(frame.dual.changeAt===frame.tick) checks.push({tick:frame.tick,label:ring.changeStarted})
          if(frame.dual.outerAt===frame.tick) checks.push({tick:frame.tick,label:ring.inOuterLane})
        }
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if(end.world==='rural-tour' && end.thaw) {
        observations.labels![0].textContent='Havainnot ja kelirikkokohdat'
        for(const [index,patch] of thawRoad.patches.entries()) {
          const entry=end.thaw.entries.find(e=>e.index===index)
          const clear=frames.find(f=>f.world==='rural-tour' && f.distance>patch.at+patch.halfLength+2.2)
          if(entry) checks.push({tick:entry.tick,label:patch.name+' · ensikosketus'})
          if(clear) checks.push({tick:clear.tick,label:patch.name+' · ohitettu'})
        }
        const brake=frames.find(f=>f.world==='rural-tour' && f.brake>0)
        if(brake) checks.push({tick:brake.tick,label:'Ensimmäinen jarrutus'})
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world==='rural-tour' && end.economy?.limitEntry) {
        const {tick,speed}=end.economy.limitEntry
        observations.labels![0].textContent='Havainnot ja nopeusrajoitus'
        checks.push({tick,label:'Nopeus 40-merkillä · '+kmh(speed)+' km/h'})
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world === 'course' && end.assists) {
        observations.labels![0].textContent = 'Havainnot ja ajoavustimet'
        for (const [key,label] of [['absActive','ABS säätää jarrutusta'],['locked','Pyörät lukossa'],['escActive','Ajonvakautus korjaa luistoa']] as const) {
          const first = frames.find(f => f.world === 'course' && f.assists?.[key])
          if (first) checks.push({tick:first.tick,label})
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if ('rain' in end && end.rain) {
        observations.labels![0].textContent = 'Katsehavainnot ja pyyhkimet'
        let active = false
        for (const frame of frames) {
          if ('rain' in frame && frame.rain && active !== frame.rain.wipers) {
            active = frame.rain.wipers
            checks.push({tick:frame.tick,label:active ? 'Pyyhkimet päälle' : 'Pyyhkimet pois'})
          }
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      const parked=end.world==='course'?end:end.world==='exam-road'?end.parking:null
      if(parked?.exit){
        const copy = examRoadText[language]
        observations.labels![0].textContent=copy.exitChecks
        const offset=end.tick-parked.tick
        const {openedAt,leftAt}=parked.exit
        if(openedAt!==null) checks.push({tick:offset+openedAt,label:copy.openedDoor})
        if(leftAt!==null) checks.push({tick:offset+leftAt,label:copy.exitMarker})
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if(end.world==='course' && end.cabin.technical){
        for(const c of end.cabin.technical) if(c.answer) {
          const labels=inspectionText[language]
          checks.push({tick:c.answer.tick,label:inspectionPart(c.topic,language).name+' · '+(c.answer.hold?labels.heldLabel:labels.approvedLabel)})
        }
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world === 'motorway') {
        const motorwayCopy = ruralReview[language]
        observations.labels![0].textContent = motorwayCopy.checks
        if (end.mergedAt !== null) checks.push({tick:end.mergedAt,label:motorwayCopy.merged})
        if (end.exitAt !== null) checks.push({tick:end.exitAt,label:motorwayCopy.exitLane})
        for (const {tick,limit,ahead} of motorwayLimitChanges(frames.filter(frame=>frame.world==='motorway'))) {
          checks.push({tick,label:ahead ? motorwayCopy.limitAhead(limit) : motorwayCopy.currentLimit(limit)})
        }
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world === 'overtaking' && end.hardBrake && end.tick >= end.hardBrake.startTick) {
        observations.labels![0].textContent = 'Havainnot ja ajoneuvojen jarrutukset'
        checks.push({tick:end.hardBrake.startTick,label:'Edellä ajavan jarruvalot syttyivät'})
        let braking = false
        for (const frame of frames) {
          if (frame.world !== 'overtaking') continue
          if (!braking && frame.brake > 0) checks.push({tick:frame.tick,label:'Oma jarrutus alkoi'})
          braking = frame.brake > 0
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'overtaking' && end.distraction) {
        const d = end.distraction
        observations.labels![0].textContent = 'Havainnot ja tarkkaavaisuus'
        if (end.tick>=d.cueTick) checks.push({tick:d.cueTick,label:distractionCue[d.kind]})
        if (d.deferredAt!==null) checks.push({tick:d.deferredAt,label:'Lukeminen siirrettiin tauolle'})
        if (d.engagedAt!==null) checks.push({tick:d.engagedAt,label:d.kind==='phone' ? 'Puhelin otettiin käteen' : 'Katse siirtyi kutsukorttiin'})
        if (d.returnedAt!==null) checks.push({tick:d.returnedAt,label:'Lukeminen päättyi'})
        if (d.enteredAt!==null) checks.push({tick:d.enteredAt,label:'Auto levähdyspaikalla'})
        if (d.kind==='fatigue' && end.outcome==='finished') checks.push({tick:end.tick,label:'Pysäköity lepoa varten'})
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world === 'lane-change' && end.rearAmbulance) {
        const lane = cityReview[language].lane
        observations.labels![0].textContent = lane.observations
        if (end.rearAmbulance.passedAt !== null) checks.push({tick:end.rearAmbulance.passedAt,label:lane.rearPassed})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'street' && end.traffic.some(a => a.ambulance)) {
        const text = junctionPractice[language]
        observations.labels![0].textContent = text.ambulanceEvents
        const cleared = frames.find(frame => frame.world === 'street' && frame.traffic.some(a => a.ambulance && ambulanceCleared(a,frame.x)))
        if (cleared) checks.push({tick:cleared.tick,label:text.ambulancePassed})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if(end.world==='shared-street') {
        const text=sharedStreetText[language]
        if(end.enteredAt!==null) checks.push({tick:end.enteredAt,label:text.entry})
        if(end.startedAt!==null) checks.push({tick:end.startedAt,label:end.sign==='E28'?text.rider:text.walker})
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world === 'roadworks') {
        const text=roadworksText[language]
        observations.labels![0].textContent = text.events
        if (end.clearedTick !== null) checks.push({tick:end.clearedTick,label:text.passed})
        const permission = frames.find(f => f.world === 'roadworks' && f.released)
        if (permission) checks.push({tick:permission.tick,label:text.released})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'railway' && end.train) {
        const text=railwayText[language]
        observations.labels![0].textContent = text.events
        const entered = frames.find(f => f.world === 'railway' && trainPhase(f.train) === 'on-road')
        const cleared = frames.find(f => f.world === 'railway' && trainPhase(f.train) === 'clear')
        if (entered) checks.push({tick:entered.tick,label:text.entered})
        if (cleared) checks.push({tick:cleared.tick,label:text.cleared})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'street' && end.tram) {
        const text = junctionPractice[language]
        observations.labels![0].textContent = text.tramEvents
        const cleared = frames.find(frame => frame.world === 'street' && frame.tram && tramCleared(frame.tram,frame.x))
        if (cleared) checks.push({tick:cleared.tick,label:text.tramPassed})
        if (end.tram.arrivedAt !== null) checks.push({tick:end.tram.arrivedAt,label:text.tramStopped})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'street' && end.turner?.turnStartedAt != null) {
        const text = junctionPractice[language]
        observations.labels![0].textContent = text.turnEvents
        checks.push({tick:end.turner.turnStartedAt,label:text.turnStarted})
        const brake = frames.find(frame => frame.world === 'street' && frame.brake > 0)
        if (brake) checks.push({tick:brake.tick,label:text.brake})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'crossing' && crossings.scenarios[end.crossing].stoppedVan) {
        const copy = screenedCrossingText[language]
        observations.labels![0].textContent = copy.observations
        for (let i=1; i<frames.length; i++) {
          const previous = frames[i-1], frame = frames[i]
          if (previous.world !== 'crossing' || frame.world !== 'crossing') continue
          if (frame.stoppedBeside && !previous.stoppedBeside) checks.push({tick:frame.tick,label:copy.stopped})
          if (previous.z - 2.2 >= vanFront && frame.z - 2.2 < vanFront) checks.push({tick:frame.tick,label:copy.passed})
          const screened = vanScreensWalker(frame)
          if (screened !== vanScreensWalker(previous)) checks.push({tick:frame.tick,label:screened ? copy.blocked : copy.visible})
          if (walkerOnFarPavement(frame) && !walkerOnFarPavement(previous)) checks.push({tick:frame.tick,label:copy.pavement})
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'crossing' && end.runStartedAt != null) {
        const text=crossingPracticeText[language]
        observations.labels![0].textContent = text.events
        checks.push({tick:end.runStartedAt,label:text.run})
        const brake = frames.find(frame => frame.world === 'crossing' && frame.brake > 0)
        if (brake) checks.push({tick:brake.tick,label:text.brake})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'night-road') {
        const braking = end.animal && frames.find(f => f.world === 'night-road' && f.brake > 0)
        const wildlife = nightDrivingText[language]
        if (braking) checks.push({tick:braking.tick,label:wildlife.brake})
        for (const [i,frame] of frames.entries()) {
          const previous = frames[i-1]
          if (frame.world !== 'night-road' || previous?.world !== 'night-road') continue
          if (frame.highBeam !== previous.highBeam) checks.push({tick:i,label:frame.highBeam ? riskCueText[language].high : riskCueText[language].low})
          if (frame.animal) {
            const name = wildlife.names[frame.animal.species]
            if (i === frame.spottedTick) checks.push({tick:i,label:wildlife.spotted(name)})
            if (i === frame.animal.startedAt) checks.push({tick:i,label:wildlife.moved(name)})
            if (i === frame.animal.clearedAt) checks.push({tick:i,label:wildlife.cleared(name)})
          } else if (i === frame.spottedTick) checks.push({tick:i,label:riskReview[language].sightingMarker})
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'crossing' && end.season) {
        const text=crossingPracticeText[language]
        observations.labels![0].textContent = text.surface
        const entry = frames.find(f => f.world === 'crossing' && f.season && axlesOnPatch(f.season,f.z) > 0)
        if (entry) {
          checks.push({tick:entry.tick,label:text[end.season]+' · '+text.first+' · '+kmh(entry.speed)+' km/h'})
          const exit = frames.find(f => f.tick > entry.tick && f.world === 'crossing' && f.season && !axlesOnPatch(f.season,f.z))
          if (exit) checks.push({tick:exit.tick,label:text.exit})
        }
        if (end.runStartedAt == null) {
          const brake = frames.find(f => f.world === 'crossing' && f.brake > 0)
          if (brake) checks.push({tick:brake.tick,label:text.brake})
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'crossing' && end.glass) {
        const text = demisterText[language]
        observations.labels![0].textContent = text.events
        let blower = false, obscured = true
        for (const frame of frames) {
          if (frame.world !== 'crossing' || !frame.glass) continue
          if (frame.glass.blower !== blower) {
            blower = frame.glass.blower
            checks.push({tick:frame.tick,label:blower ? text.on : text.off})
          }
          if (viewObscured(frame.glass) !== obscured) {
            obscured = !obscured
            checks.push({tick:frame.tick,label:obscured ? text.misted : text.visible})
          }
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.frontFog !== undefined || end.rearFog !== undefined || end.hazardsSince !== undefined || end.horn !== undefined || end.parkingBrake !== undefined || parked?.exit) {
        if (!parked?.exit) observations.labels![0].textContent = copy.controls
        let front = false, rear = false, hazards = false, hornHeld = false
        let brakeApplied = false
        for (const frame of frames) {
          const applied = parkingBrakeApplied(frame)
          if (applied !== brakeApplied) {
            brakeApplied = applied
            checks.push({tick:frame.tick,label:applied ? copy.brakeOn : copy.brakeOff})
          }
          if (!!frame.horn !== hornHeld) {
            hornHeld = !!frame.horn
            checks.push({tick:frame.tick,label:hornHeld ? copy.hornOn : copy.hornOff})
          }
          if ((frame.hazardsSince != null) !== hazards) {
            hazards = frame.hazardsSince != null
            checks.push({tick:frame.tick,label:hazards ? copy.hazardsOn : copy.hazardsOff})
          }
          if (!!frame.frontFog !== front) {
            front = !!frame.frontFog
            checks.push({tick:frame.tick,label:front ? copy.frontFogOn : copy.frontFogOff})
          }
          if (!!frame.rearFog !== rear) {
            rear = !!frame.rearFog
            checks.push({tick:frame.tick,label:rear ? copy.rearFogOn : copy.rearFogOff})
          }
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      stationChecks.clear()
      stationPasses.clear()
      if (end.world==='kamppi') {
        observations.labels![0].textContent=copy.controls
        // The closest frame precedes confirmation of the pass, so use the completed drive.
        for (const event of end.events) {
          if (event.rule!=='carNearMiss') continue
          const label=stationCarLabels[language][event.carIndex]+' · '+clearanceReading(event.closePass,language)
          stationPasses.set(event.tick,label)
          checks.push({tick:event.tick,label})
        }
        for (const frame of frames) {
          if (frame.world==='kamppi' && frame.crossedLight!==undefined)
            checks.push({tick:frame.tick,label:stationCrossing(frame.crossedLight,frame.tick,language,frame.pedestrians)})
          if (frame.world!=='kamppi' || !frame.tick) continue
          const before=frames[frame.tick-1]
          if (before.world!=='kamppi') continue
          if (frame.change) {
            const copy=stationChangeText[language],phase=frame.change.phase
            const label=[
              passedOnRight(frame) && !passedOnRight(before) && copy.passed,
              phase!==before.change?.phase && phase!=='approach' && copy[phase],
              frame.signal!==before.signal && turnLabels[language].signal[frame.signal],
            ].filter(Boolean).join(' · ')
            if (label) {
              stationChecks.set(frame.tick,label)
              checks.push({tick:frame.tick,label})
            }
          }
          frame.pedestrians?.forEach((actor,i)=>{
            const prev=before.pedestrians?.[i]
            const label=prev && crossingMoment(actor,prev,frame.tick,language)
            if (label) {
              stationChecks.set(frame.tick,label)
              checks.push({tick:frame.tick,label:label+' · '+stationText[language][actor.site.at<stationFork ? 'street' : 'station']})
            }
          })
          if (!frame.traffic) continue
          const car=nearestAhead(frame.traffic,frame)
          if (!car || car.at-frame.along>38) continue
          const prev=before.traffic?.[frame.traffic.indexOf(car)]
          if (!prev) continue
          const t=queueText[language]
          const label=car.speed===0 && prev.speed>0 ? t.waiting : car.speed>0 && prev.speed===0 ? t.moving :
            car.braking && !prev.braking ? t.braking : undefined
          if (label) checks.push({tick:frame.tick,label})
        }
        checks.sort((a,b)=>a.tick-b.tick)
      }
      kallioChecks=end.world==='kallio' && end.turnSignals ? kallioReplayChecks(frames,record.inputs,checks,language) : undefined
      if (kallioChecks) observations.labels![0].textContent=copy.controls
      entryChecks=end.world==='rural-entry' ? ruralEntryReplay(frames,checks,language) : undefined
      if (entryChecks) observations.labels![0].textContent=ruralReview[language].entryChecks
      const grouped=kallioChecks ?? entryChecks?.labels
      const options=grouped ? Array.from(grouped,([tick,label])=>({tick,label})) : checks
      observations.replaceChildren(new Option(options.length ? copy.seekCheck : copy.noChecks, ''))
      for (const {tick,label} of options) observations.add(new Option(seconds(tick,language) + ' · ' + label,String(tick)))
      observations.disabled = !options.length
      timeline.max = String(frames.length - 1)
      playback = ReplayFrames.fromFrames(record, frames)
      const brakeJump = end.eventTick === null && end.world === 'course' && end.braking?.startTick != null
      const avoidanceJump = end.world === 'course' && !!end.avoidanceStart
      el('rut-change').hidden = !(end.world === 'course' && end.cornerRun?.ruts?.firstChange != null)
      const cornerJump = end.world === 'course' && !!end.cornerRun?.entry
      const risk = riskReview[language]
      el('rut-change').textContent = risk.rutChange
      jump.textContent = cornerJump ? risk.jumpCorner : avoidanceJump ? risk.jumpAvoidance : brakeJump ? risk.jumpBrake : copy.seekError
      jump.hidden = end.eventTick === null && !brakeJump && !avoidanceJump && !cornerJump
      position = Math.max(0, Math.min(end.tick, atTick ?? (end.eventTick ?? 0) - 2 * HZ))
      driver = false
      playing = false
      feedback(end, tick => {
        position = tick
        playing = false
        if (stationPasses.has(tick) || entryChecks?.overhead.has(tick)) driver=false
        update()
      }, savedReport ? translateSavedAssessment(savedReport, end, language) : language === 'fi' ? assessment : undefined, record, retry, language)
      update()
    },
    reportContext(language: LessonLanguage) {
      playing = false
      update()
      const displayEvents = language === 'fi' ? undefined : translateSavedAssessment(assessment, playback!.last, language).events
      return { record: recording, tick: Math.floor(position), events: assessment.events, displayEvents }
    },
    pause() {
      if (playing) { playing = false; update() }
    },
    advance(secondsElapsed: number) {
      if (!playing) return
      const first = Math.floor(position) + 1
      position = Math.min(lastIndex(), position + secondsElapsed * HZ)
      if (position >= lastIndex()) playing = false
      let passedHorn = false
      for (let i = first; i < Math.floor(position); i++) passedHorn ||= !!frameAt(i).horn
      update(passedHorn)
    },
    frameAt(tick: number) { return playback?.at(tick) },
    get recording() { return recording },
    get state() { return frameAt(Math.floor(position)) },
    get head() { return recording.inputs[Math.floor(position) - 1]?.head },
    get camera(): 'above' | 'driver' { return driver ? 'driver' : 'above' },
  }
}
