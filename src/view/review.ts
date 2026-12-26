import { peltotieFeedback, peltotieReplay } from './peltotie-review'
import { pitchTrack } from './body-pitch'
import { attemptEvents } from '../learning/history'
import { retryTurnStart } from '../learning/turn-retry'
import { driveHistoryText } from '../content/drive-history-text'
import { isRiskCourse, riskCourseText } from '../content/risk-course-text'
import { showAssistComparison } from './assist-comparison'
import { viewObscured } from '../sim/condensation'
import {exitConfig} from '../sim/vehicle-exit'
import { replayControls } from './replay-controls'
import { progressCopy } from './lesson-progress-copy'
import { showFogLightAdvice } from './fog-light-advice'
import { inspectionSource } from '../content/technical-checks'
import { inspectionPart, inspectionText } from '../content/inspection-language'
import { inspectionReading } from '../sim/technical-inspection'
import { cityCueText } from '../content/city-cue-text'
import { cityReview } from '../content/city-feedback'
import { ruralReview } from '../content/rural-feedback'
import { nightRules, riskCourseSummaries, riskReview } from '../content/risk-feedback'
import { nightGuideText } from '../content/night-guide-text'
import { nightDrivingText } from '../content/night-driving-text'
import { manualReview } from '../content/manual-driving-review'
import { riskCueText } from '../content/risk-cue-text'
import { ruralCueText } from '../content/rural-cue-text'
import { HZ, junctions, lightsAt, rightJunctionIncident, yieldRight } from '../sim/intersection'
import { junctionWinter } from '../content/winter-junction'
import { assess, missingInspectionItems, translateSavedAssessment, type RatedEvent } from '../learning/assessment'
import { showAssessment } from './assessment'
import { assessmentText, handlingStrengths, reverseFinding } from '../content/assessment-translations'
import { steeringFinding } from '../content/steering-feedback'
import { bendFinding } from '../content/bend-feedback'
import { stoppingContact } from '../content/stopping-feedback'
import { junctionFeedback } from '../content/junction-feedback'
import { emptyScanSummary, winterScanSummary } from '../content/junction-replay-text'
import { junctionPractice } from '../content/junction-practice-text'
import { startedBraking } from './replay-brake'
import { residentialReview, residentialRule, residentialStrengths } from '../content/residential-feedback'
import {cycleTurnReplayText} from '../content/cycle-turn-replay-text'
import {leftTurnReplayText} from '../content/left-turn-replay-text'
import { crossingPracticeText, demisterText, sharedStreetText } from '../content/urban-practice-text'
import { translatedTask } from '../content/guided-task-translations'
import { sectionLabel, trafficAct, trafficActEditions } from '../content/law-reviews'
import { guidedTaskText } from '../content/guided-task-translations'
import { lessonOverview, type LessonLanguage } from '../content/lesson-translations'
import { lessons } from '../learning/lessons'
import { ruleDetail } from './rule-detail'
import { reconstruct, yieldExample, type Recording, type Session } from '../sim/replay'
import { ReplayFrames } from '../sim/replay-frames'
import { observationLog } from '../sim/observation'
import { cockpitGaze, visibilityText } from '../content/cockpit-language'
import { curbDepartureText } from '../content/curb-departure-text'
import { departure, departureTrafficPosition } from '../sim/departure'
import { departureExample } from '../sim/departure-example'
import { detour, missedRouteSign, signposted } from '../sim/signposted'
import { cyclePractice, unsignedCycleText } from '../content/cycle-crossing-practice'
import { freeSignalText, freeText } from '../content/free-driving'
import { freeGuideText } from '../content/free-guide-text'
import { kallioText } from '../content/kallio-approach'
import { kallioYieldText } from '../content/kallio-crossings'
import { plannedText, routeLabel } from '../content/kallio-route-drive'
import { cityDriveHint, kallioDrivingHint, stationCrossing, stationHint } from './driving-speech'
import { queueDistance, stationLesson } from '../content/kamppi-station'
import { cityLesson } from '../content/city-drives'
import { cityStopLine } from './city-drive-guide'
import { stationGap } from '../sim/kamppi'
import { freeCue } from '../sim/free-driving'
import { motorway } from '../content/motorway-road'
import { motorwayLimit, upcomingMotorwayLimit } from '../sim/motorway'
import { ruralMoment, ruralPracticeFeedback, ruralTourReplay } from './rural-tour-review'
import { assistedAt } from '../sim/rural-assistance'
import { ruralSkipText } from './rural-skip'
import { examRoadText } from '../content/exam-road-text'
import { residentialExamText } from '../content/residential-exam-text'
import { examSpeed } from './residential-exam-guide'
import { ruralEntry } from '../sim/rural-entry'
import { groupRoadMoments } from './rural-entry-replay'
import { parkingFeedback, parkingMoment, parkingReplay } from './parking-review'
import { sharedStreet } from '../sim/shared-street'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import { roadworks, workLimit } from '../sim/roadworks'
import { railway, trainPhase } from '../sim/railway'
import { railwayText } from '../content/railway-text'
import { railwayReplayText } from '../content/railway-replay-text'
import { roadworksText } from '../content/roadworks-text'
import { busStop } from '../sim/bus-stop'
import { busLaneStage, laneChange } from '../sim/lane-change'
import { laneChangeExample } from '../sim/lane-change-example'
import { laneChangeComparison, laneChangeHeading } from './lane-change-guide'
import { axlesOnPatch } from '../content/seasonal-crossing'
import { crossingSpeed } from './crossing-guide'
import { crossingReplayText } from '../content/crossing-replay-text'
import { screenedCrossingText } from '../content/screened-crossing-text'
import { crossings, vanScreensWalker, walkerOnFarPavement } from '../sim/crossing'
import { crossingExample } from '../sim/crossing-example'
import { cycleTurnExample } from '../sim/cycle-turn-example'
import { leftTurnExample } from '../sim/left-turn-example'
import { nightRoad } from '../sim/night-road'
import { ambulanceCleared } from '../sim/emergency-vehicle'
import { tramCleared } from '../sim/tram'
import { cycleTurn } from '../sim/cycle-turn'
import { leftTurn } from '../sim/left-turn'
import { turnLightCaption } from './exercises'
import { roundabout, roundaboutRoute } from '../sim/roundabout-road'
import { roundaboutExample } from '../sim/roundabout-example'
import { roundaboutReplayText } from '../content/roundabout-replay-text'
import { narrowRoad, signedRoadFor } from '../content/road-scenarios'
import { narrowStreetText } from '../content/narrow-street-text'
import { narrowStreet } from '../sim/narrow-street'
import { narrowTraffic } from './narrow-street-guide'
import { drills } from '../sim/practice'
import { handlingText, isHandlingPractice, reverseCornerFailure, reverseCornerText } from '../content/handling-text'
import { threePointText, turnFeedback } from '../content/three-point-text'
import { handlingMoment, handlingReplay } from './handling-review'
import { createReplayGuide } from './replay-guide'
import { minuteTicks, ReplayCursor, replayTime, timelineClock } from './replay-time'
import { replayMoments } from './replay-moments'
import { junctionMistakeTick } from './junction-replay'
import { cycleTurnConflictTick } from './cycle-turn-guide'
import { leftTurnIncidentTick } from './left-turn-guide'
import { narrowIncidentTick } from './narrow-street-guide'
import { departureIncidentTick } from './departure-guide'
import { showStoppingComparison } from './stopping-comparison'
import { driverAssistsSource, stoppingDistanceSource } from '../content/braking-surfaces'

import { schoolSpeed } from './school-guide'
import { signGuideText } from '../content/sign-guide-text'
import { schoolZoneText } from '../content/school-zone-text'
import { nearChildren, postedLimit, schoolZone } from '../sim/school-zone'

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

export type RetryPrompt = {tick:number,turnStart?:number,titles:Record<LessonLanguage,string>}
export type RetryControls = {fromTick?:number,clipId?:string,run:(prompt:RetryPrompt)=>void,playback?:ReplayFrames}
type World = Session['world']

function trafficActSource(reference: string, language: LessonLanguage, ...additional:(string|undefined)[]) {
  const act = trafficActEditions[language]
  source.href = act.url
  source.hreflang = act.language
  const prefix = trafficAct.title + ', '
  const label = (ref:string) => ref.startsWith(prefix) ? act.title + ', ' + sectionLabel(ref.slice(prefix.length), language) : ref
  source.textContent = [reference,...additional].filter((s):s is string=>!!s).map(label).join(' · ')
}

// Practice worlds whose verdict is plain text: a title, a summary, a tip and the law it rests on.
// Worlds with interactive summaries (signposted routes, the course, junctions) build their own panels in feedback().
interface VerdictText { title: string, body: string, tip: string, source: string, more?: (string | undefined)[] }
interface VerdictContext { report: ReturnType<typeof assess>, language: LessonLanguage, recording?: Recording }
type Verdict<W extends World> = (final: Extract<Session, { world: W }>, context: VerdictContext) => VerdictText
const finishedClean = (final: { outcome: Session['outcome'], events: readonly unknown[] }) => final.outcome === 'finished' && !final.events.length

const worldVerdicts: { [W in World]?: Verdict<W> } = {
  school: (final, {language}) => {
    const clean = finishedClean(final), school = schoolZoneText[language]
    return { title: clean ? school.safe : school.heading,
      body: clean ? school.success : final.outcome === 'timeout' ? school.timeout : school.review, tip: '', source: schoolZone.source }
  },
  'narrow-street': (final, {language}) => {
    const clean = finishedClean(final), copy = narrowStreetText[language]
    const sign = narrowRoad.meetings.get(final.scenarioId)?.player.code
    return { title: clean ? copy.success : copy.heading,
      body: clean ? copy.clean[sign ?? 'unsigned'] : final.outcome === 'timeout' ? copy.timeout : copy.review, tip: '',
      source: narrowStreet.source + (sign ? ' sekä merkit B3 ja B4' : '') }
  },
  roundabout: (final, {language}) => {
    const clean = finishedClean(final), ring = residentialReview[language]
    const {exitNumber, target} = roundaboutRoute(final.scenarioId)
    const body = final.dual ? (clean ? ring.dualClear : ring.dualReview)
      : clean ? ring.ringClear(exitNumber, target.outgoing.street.name) : final.outcome === 'timeout' ? ring.ringTimeout : ring.ringReview
    return { title: clean ? ring.ringSuccess : ring.ringHeading, body, tip: '',
      source: final.dual ? 'Tieliikennelaki 729/2018, 35 ja 48 §' : roundabout.source }
  },
  'left-turn': (final, {language}) => {
    const clean = finishedClean(final), city = cityReview[language]
    return { title: clean ? city.turnSuccess : city.turnHeading,
      body: clean ? (final.signalOffsetSeconds === undefined ? city.turnGap : city.turnClear)
        : final.outcome === 'timeout' ? city.turnTimeout : city.turnReview,
      tip: '', source: leftTurn.source, more: [final.signalOffsetSeconds !== undefined ? leftTurn.signalSource : undefined] }
  },
  'cycle-turn': (final, {language}) => {
    const clean = finishedClean(final), turn = residentialReview[language], scooter = final.riderKind === 'scooter'
    return { title: clean ? turn.turnSuccess : turn.turnHeading,
      body: clean ? turn.turnClear(scooter) : final.outcome === 'timeout' ? turn.turnTimeout : turn.turnReview(scooter), tip: '',
      source: scooter ? 'Tieliikennelaki 729/2018, 24 ja 52 §' : cycleTurn.source }
  },
  crossing: (final, {language}) => {
    const clean = finishedClean(final), crossing = residentialReview[language]
    const tip = final.season ? crossingPracticeText[language].surfaceReview
      : crossings.scenarios[final.crossing].stoppedVan ? screenedCrossingText[language].review
      : final.runStartedAt != null ? crossingPracticeText[language].childReview : ''
    return { title: clean ? crossing.crossingSuccess : crossing.crossingHeading,
      body: clean ? (final.stoppedBeside ? crossing.stopped : crossing.clear)
        : final.outcome === 'timeout' ? crossing.crossingTimeout : crossing.crossingReview,
      tip, source: final.glass ? 'Tieliikennelaki 729/2018, 5 ja 27 §'
        : final.runStartedAt !== undefined ? 'Tieliikennelaki 729/2018, 27 ja 29 §' : crossings.source }
  },
  overtaking: (final, {language}) => peltotieFeedback(final, language),
  motorway: (final, {report, language}) => {
    const first = report.events[0], rural = ruralReview[language]
    return { title: first?.title ?? (final.outcome === 'finished' ? rural.motorwaySuccess : rural.motorwayIncomplete),
      body: first?.tip ?? (final.outcome === 'finished' ? rural.motorwayClear : rural.motorwayReview), tip: '', source: motorway.source }
  },
  'rural-entry': (final, {language}) => {
    const clean = finishedClean(final), rural = ruralReview[language]
    return { title: clean ? rural.entrySuccess : rural.entryHeading,
      body: clean ? rural.entryClear : final.outcome === 'timeout' ? rural.timeout : rural.entryReview,
      tip: final.events.some(e => e.rule === 'yield') ? rural.entryYield : '', source: ruralEntry.source }
  },
  parking: (final, {language}) => parkingFeedback(final, language),
  'shared-street': (final, {language, recording}) => {
    const variant = Object.values(sharedStreet.scenarios).find(v => v.id === final.scenarioId)!
    const clean = finishedClean(final), text = sharedStreetText[language]
    const goals = language === 'fi' ? variant.goals : residentialStrengths[language][final.scenarioId]
    return { title: variant.name + ' · ' + (clean ? text.success : text.feedback),
      body: clean ? goals?.['Muiden huomioiminen'] ?? text.success : text.review,
      tip: recording?.authored?.brief ?? (language === 'fi' ? variant.brief : translatedTask(final.scenarioId, language)!.brief),
      source: sharedStreet.source + ', ' + ({E24: '43', E26: '44', E28: '45'}[final.sign]) + ' §' }
  },
  roadworks: (final, {language}) => {
    const clean = finishedClean(final), text = roadworksText[language]
    return { title: clean ? text.success : text.heading, body: clean ? text.clean : text.review, tip: text.tip, source: roadworks.source }
  },
  railway: (final, {language}) => {
    const clean = finishedClean(final), text = railwayText[language]
    return { title: clean ? text.success : text.heading, body: clean ? text.clean : !final.train ? text.reviewClear : text.review,
      tip: text.tip, source: railway.source }
  },
  'bus-stop': (final, {language}) => {
    const clean = finishedClean(final), city = cityReview[language]
    return { title: clean ? city.busSuccess : city.busHeading, body: clean ? city.busClear : city.busReview, tip: '', source: busStop.source }
  },
  'lane-change': (final, {language}) => {
    const clean = finishedClean(final), city = cityReview[language], lane = city.lane
    const body = clean ? city.laneClear : city.laneReview
    if (final.busLane) return { title: clean ? lane.busLaneClear : lane.busLaneHeading, body, tip: lane.busLaneTip,
      source: 'Tieliikennelaki 729/2018, 20, 35 ja 48 § sekä liite 3.5, E9 ja E10' }
    if (final.zipper) return { title: clean ? lane.zipperClear : lane.zipperHeading, body, tip: lane.zipperTip,
      source: 'Tieliikennelaki 729/2018, 20, 35 ja 48 § sekä liite 3.5, E30' }
    if (final.rearAmbulance) return { title: clean ? lane.ambulanceClear : lane.ambulanceHeading, body, tip: lane.ambulanceTip,
      source: 'Tieliikennelaki 729/2018, 10, 35 ja 48 §' }
    return { title: clean ? city.laneSuccess : city.laneHeading, body, tip: '', source: laneChange.source }
  },
  departure: (final, {language}) => {
    const clean = finishedClean(final), copy = curbDepartureText[language]
    return { title: clean ? copy.success : copy.heading,
      body: clean ? copy.clear : final.exit === 'kerb' ? copy.kerb : final.exit === 'wrong-lane' ? copy.wrongLane
        : final.outcome === 'timeout' ? copy.timeout : copy.review,
      tip: final.exit ? copy.exitTip : '', source: departure.source }
  },
}

type FeedbackNavigation =
  | {openFinding:(index:number)=>void}
  | {seek:(tick:number,eventIndex?:number)=>void}

export function feedback(final:Session, navigation:FeedbackNavigation, recording:Recording, language:LessonLanguage,
  retry?:RetryControls, savedReport?:ReturnType<typeof assess>) {
  const seek = 'seek' in navigation ? navigation.seek : undefined
  const reportIn = (lang:LessonLanguage) => savedReport ? translateSavedAssessment(savedReport,final,lang) : assess(final,lang,retry?.fromTick)
  const report = reportIn(language)
  const copy = assessmentText[language]
  const city = cityReview[language]
  const rural = ruralReview[language]
  const risk = riskReview[language]
  el('feedback').lang = language
  const start = retry?.fromTick, history = driveHistoryText[language]
  const attempt = retry?.clipId ? history.clip : history
  const summary = el('retry-summary')
  summary.hidden = start === undefined && !retry?.clipId
  summary.textContent = start === undefined ? (retry?.clipId ? attempt.retry : '') : [
    attempt.retry, attempt.resumed((start/HZ).toLocaleString(language,{maximumFractionDigits:1})),
    history.newEvents(attemptEvents({assessment:report,retryFromTick:start}).length),
  ].join(' · ')
  const list = el('rule-events')
  list.replaceChildren()
  list.hidden = true
  source.removeAttribute('hreflang')
  source.hidden = final.world === 'course'
  const improvement = showAssessment(report, !!seek, language, recording.scenarioId, start, retry?.clipId)
  showStoppingComparison(final.world === 'course' && final.outcome === 'finished' ? final.braking : null,language,recording)
  showAssistComparison(final.world === 'course' && final.assists ? recording : undefined, language)
  for (const [index,entry] of report.events.entries()) {
    const { tick } = entry
    const item = document.createElement('li')
    const title = document.createElement('button')
    title.id = 'rule-event-' + index
    title.textContent = (start && tick<=start ? attempt.inherited+' · ' : '') + replayTime(tick, language) + ' · ' + entry.title
    title.type = 'button'
    title.className = 'secondary'
    if ('openFinding' in navigation) {
      title.title = progressCopy[language].review
      title.addEventListener('click', () => navigation.openFinding(index))
    } else title.addEventListener('click', () => navigation.seek(tick,index))
    item.append(title, ruleDetail(entry, language))
    if (retry && Number.isInteger(tick) && tick >= 0 && tick <= recording.inputs.length) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'secondary'
      button.textContent = copy.retry
      button.setAttribute('aria-describedby',title.id)
      button.addEventListener('click', () => {
        // Several findings can share a tick. Keep the selected row even in
        // older saved reports, whose findings may differ from a fresh drive.
        const label = (lang:LessonLanguage) => lang===language ? entry.title : reportIn(lang).events[index]?.title ?? entry.title
        const turnStart=retryTurnStart(recording,final,entry,language,retry.playback)
        retry.run({tick,turnStart,titles:{fi:label('fi'),sv:label('sv'),en:label('en')}})
      })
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
  if (final.world==='city-drive') {
    const lesson=cityLesson(language,final.scenarioId),event=report.events[0]
    el('feedback-title').textContent=cityDriveHint(final,language)
    el('feedback-body').textContent=lesson.place+' · '+Math.round(Math.abs(final.speed)*3.6)+' km/h'
    el('feedback-tip').textContent=event?.tip ?? lesson.review
    source.hidden=!event?.section.includes('§')
    if (!source.hidden) trafficActSource('Tieliikennelaki 729/2018, '+event.section.replace('Tieliikennelaki ',''),language)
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
    el('feedback-tip').textContent = final.cyclist?.entry ? unsignedCycleText[language].priority+' '+unsignedCycleText[language].tip :
      practice ? freeCue(final,language) : improvement?.tip ?? (final.arrived ? copy.arrived+' · '+copy.places[final.destination] : copy.review)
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
    const findings=report.events.filter(e=>e.practiceId===drills.exit.id)
    el('feedback-body').textContent = findings.length ? findings.map(e=>e.title+'.').join(' ') :
      exit.leftAt !== null && !exit.events.length ? examCopy.safeExit : examCopy.checkExit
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
  if ((final.world==='street' || final.world==='crossing' || final.world==='roundabout' ||
    final.world==='left-turn' || final.world==='cycle-turn' || final.world==='narrow-street') && final.outcome==='finished' && final.events.length===1 && final.events[0].rule==='speed') {
    const event=report.events[0]
    el('feedback-title').textContent=event.title
    el('feedback-body').textContent=event.tip
    el('feedback-tip').textContent=''
    trafficActSource('Tieliikennelaki 729/2018, '+event.section,language)
    return
  }
  if (final.world === 'street' && (final.junction !== 'right' || rightIncident?.rule === 'nearMiss')) {
    const clean = final.outcome === 'finished' && !final.events.length
    const empty = junctions[final.junction].checkBothSides && !final.traffic.length
    const junction = junctionFeedback[language]
    el('feedback-title').textContent = clean ? junction.success : junction.heading
    el('feedback-body').textContent = clean ? (empty ? junction.empty : final.stoppedAtLine ? junction.stopped : junction.gap)
      : final.outcome === 'timeout' ? junction.timeout
      : final.junction==='empty' && final.events.some(e=>e.rule==='scan') ? emptyScanSummary(language,final) : junction.review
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
    if (final.junction==='winterYield' && final.outcome==='finished' && final.events.length===1 &&
      (final.events[0].rule==='snowbank' || final.events[0].rule==='scan')) {
      el('feedback-body').textContent = winterScanSummary(language,final)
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
  if (final.world === 'rural-tour') {
    const practice=ruralPracticeFeedback(final,language)
    if (practice) {
      el('feedback-title').textContent=practice.title
      el('feedback-body').textContent=practice.body
      el('feedback-tip').textContent=practice.tip
      source.href=practice.url
      source.textContent=practice.source
      source.hreflang='fi'
      return
    }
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
  const verdict = worldVerdicts[final.world] as Verdict<typeof final.world> | undefined
  const text = verdict?.(final as never, { report, language, recording })
  if (text) {
    el('feedback-title').textContent = text.title
    el('feedback-body').textContent = text.body
    el('feedback-tip').textContent = text.tip
    trafficActSource(text.source, language, ...(text.more ?? []))
    return
  }
  if (final.world === 'course') {
    if (final.drill !== 'combined') {
      const success = final.outcome === 'finished' && final.eventTick === null
      el('feedback-title').textContent = success ? copy.success : copy.again
      const body = el('feedback-body')
      if (final.turn) {
        const event=final.outcome==='off-route'?final.turn.events.at(-1):final.turn.events[0]
        const fault=event && turnFeedback(event,language)
        body.textContent = final.contact==='cone' ? copy.cone : final.contact==='edge' ? copy.edge :
          final.outcome==='timeout' ? copy.timeout : fault?.title ?? threePointText[language].summary
        el('feedback-tip').textContent = final.contact ? copy.contactTip : final.outcome==='timeout' ?
          guidedTaskText(drills.threePoint,language).brief : fault?.tip ?? ''
        return
      }
      const manualCopy = manualReview[language]
      const task = drills[final.variant]
      const lesson = language !== 'fi' && 'lesson' in task ? lessons.find(row => row.number === task.lesson.number) : undefined
      const manualSummary = final.manual && language !== 'fi' ? handlingStrengths[language][final.variant]?.['Ajoneuvon käsittely'] : undefined
      const corner = final.variant === 'reverseCorner' ? reverseCornerText[language] : undefined
      const missedTurn = corner && final.outcome === 'off-route' ? reverseCornerFailure(final,language) : undefined
      const steering = steeringFinding(final,language)
      const boundary = bendFinding(final.cornerRun,language)
      const summary = corner ? corner.summary : language === 'fi' ? task.summary : manualSummary ?? riskCourseSummaries[language][final.variant] ?? (lesson ? lessonOverview(lesson,language).summary : task.summary)
      body.textContent = success ? summary : final.outcome === 'timeout' ? copy.timeout :
        steering ? steering.title :
        final.contact === 'cone' ? copy.cone : final.contact === 'edge' ? copy.edge :
        final.drill === 'inspection' ? copy.missing + ' · ' + missingInspectionItems(final.cabin,language) :
        final.manual?.shift ? manualCopy.shiftReport(final.manual.shift.engagedAt.length) :
        final.manual?.hill ? manualCopy.hillReport :
        final.manual ? manualCopy.launchReport(final.manual.stalls.length) :
        final.cornerRun ? boundary?.title ?? risk.cornerReview :
        missedTurn ? missedTurn.title :
        final.uncheckedReverseTick !== null && (final.sawMirror || final.sawShoulder) ? reverseFinding(final,language)+'.' :
        final.drill === 'steering' || final.drill === 'avoidance' ? copy.gates : copy.reverse
      el('feedback-tip').textContent = success ? '' : steering?.tip ?? stoppingContact(final,language)?.tip ?? missedTurn?.tip ?? guidedTaskText(task, language).brief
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
        const missing=missingInspectionItems(final.cabin,language)
        body.textContent=[...notes,...(missing?[labels.missing(missing)]:[])].join(' ')
        el('feedback-tip').textContent=''
        source.textContent=labels.source
        source.hreflang='fi'
        source.href=inspectionSource
        source.hidden=false
      }
      if (final.cornerRun?.entry) el('feedback-tip').textContent = risk.entrySpeed(final.cornerRun.entry.speedKmh.toLocaleString(language,{maximumFractionDigits:1}))
      else if (boundary) el('feedback-tip').textContent = ''
      if (final.cornerRun?.ruts?.firstChange != null) el('feedback-tip').textContent +=
        ' ' + risk.rutTime(seconds(final.cornerRun.ruts.firstChange,language))
      if (boundary) el('feedback-tip').textContent = [el('feedback-tip').textContent,boundary.tip].filter(Boolean).join(' ')
      if (final.drill === 'avoidance') {
        const first = final.avoidanceStart
        el('feedback-tip').textContent = first
          ? risk.firstSteer(Math.round(first.speedKmh),first.distance.toLocaleString(language,{maximumFractionDigits:1}))
          : risk.noSteer
        if (steering) el('feedback-tip').textContent += ' '+steering.tip
      }
      if (final.assists) {
        source.hidden = false
        source.textContent = riskCourseText[language].source
        source.hreflang = 'en'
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
    const handling=handlingText[language]
    const missed = final.uncheckedReverseTick !== null
    el('feedback-title').textContent = final.outcome !== 'finished' ? handling.incomplete : missed ? copy.again : handling.parked
    el('feedback-body').textContent = final.contact === 'cone' ? copy.cone :
      final.contact === 'edge' ? copy.edge : final.outcome !== 'finished' ? copy.timeout :
      missed ? reverseFinding(final,language)+'.' : handling.combined
    el('feedback-tip').textContent = final.contact ? stoppingContact(final,language)?.tip ?? handling.contact : missed ? copy.reverseTip : ''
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


type FrameOf<W extends World> = Extract<Session, { world: W }>
interface CaptionContext {
  index: number
  language: LessonLanguage
  cityChecks?: Map<number, string>
  entryChecks?: ReturnType<typeof groupRoadMoments>
  peltotieChecks?: ReturnType<typeof peltotieReplay>
  parkingChecks?: ReturnType<typeof parkingReplay>
  handlingChecks?: ReturnType<typeof handlingReplay>
}
type Caption<W extends World> = (frame: FrameOf<W>, context: CaptionContext) => (string | false | undefined | null)[]

/**
 * What the replay timestamp adds after the time, per world (B-54). Worlds without an entry show
 * only the time; a new world adds its replay captions here instead of in the update loop.
 */
const replayCaptions: { [W in World]?: Caption<W> } = {
  course: (frame, {index, language, handlingChecks}) => {
    const ruts = frame.cornerRun?.ruts
    return [
      ruts && riskCueText[language].ruts(ruts.onFloor),
      handlingChecks && handlingMoment(frame, language, handlingChecks.labels.get(index)),
    ]
  },
  kamppi: (frame, {index, language, cityChecks}) => {
    const gap = frame.traffic && stationGap(frame, frame.traffic)
    const cue = frame.crossedLight === undefined ? stationHint(frame, language) : stationCrossing(frame.crossedLight, frame.tick, language, frame.pedestrians)
    const moment = cityChecks?.get(index)
    const detail = moment?.includes(cue) ? [moment] : [cue, moment && !cue.includes(moment) && moment]
    return [...detail, gap && queueDistance(gap, language)]
  },
  'city-drive': (frame, {index, language, cityChecks}) => {
    const cue = frame.crossedLight === undefined ? cityDriveHint(frame, language) : cityStopLine(frame, language)!.label
    const moment = cityChecks?.get(index)
    return moment?.includes(cue) ? [moment] : [cue, moment && !cue.includes(moment) && moment]
  },
  kallio: (frame, {index, language, cityChecks}) => {
    const moment = cityChecks?.get(index)
    const hint = kallioDrivingHint(frame, language)
    return [hint, moment && !hint.endsWith(moment) && moment]
  },
  'rural-entry': (frame, context) => entryCaption(frame.speed, context),
  overtaking: (frame, context) => entryCaption(frame.speed, context),
  motorway: (frame, {language}) => {
    const copy = ruralReview[language], upcoming = upcomingMotorwayLimit(frame)
    return [copy.currentLimit(motorwayLimit(frame)), upcoming ? copy.limitAhead(upcoming) : undefined]
  },
  school: (frame, {language}) => {
    const school = schoolZoneText[language]
    return [schoolSpeed(frame.speed, language), school.sign + ' ' + postedLimit(frame.z) + ' km/h',
      nearChildren(frame.z, frame.children) && school.target + ' ' + schoolZone.triggers.cautionSpeed + ' km/h']
  },
  'night-road': (frame, {language}) => [frame.highBeam ? riskCueText[language].high : riskCueText[language].low],
  'rural-tour': (frame, {language}) => [ruralMoment(frame, language)],
  'exam-road': (frame, {language}) => [examSpeed(frame,language)],
  crossing: (frame, {language}) => {
    const parts: string[] = []
    if (frame.approachStop===frame.tick) parts.push(crossingReplayText[language].labels.approachStop)
    if (crossings.scenarios[frame.crossing].stoppedVan) {
      const copy = screenedCrossingText[language]
      parts.push(walkerOnFarPavement(frame) ? copy.pavement : vanScreensWalker(frame) ? copy.blocked : copy.visible)
    }
    if (frame.season) {
      const wheels = 2 * axlesOnPatch(frame.season, frame.z)
      const text = crossingPracticeText[language]
      const surface = language === 'fi' ? text[frame.season] + ' ' + text.wheels + ': ' : text[frame.season] + ' · ' + text.wheels + ' '
      parts.push(surface + wheels + '/4', crossingSpeed(frame.speed,language))
    }
    return parts
  },
  roadworks: (frame, {language}) => {
    const text = roadworksText[language]
    return [frame.released ? text.permission : text.stop, workLimit(frame) + ' km/h']
  },
  railway: (frame, {language}) => [railwayText[language].phase[trainPhase(frame.train)]],
  'narrow-street': (frame, {language}) => {
    const sign = narrowRoad.meetings.get(frame.scenarioId)?.player.code
    return [sign, narrowStreetText[language].traffic[narrowTraffic(frame)]]
  },
  departure: (frame, {language}) => {
    const copy = curbDepartureText[language]
    return [copy.position[departureTrafficPosition(frame)], frame.trafficBraking && copy.braking]
  },
  'bus-stop': (frame, {language}) => {
    const bus = cityReview[language].bus
    return [bus.phases[frame.phase], frame.waiting && bus.waiting]
  },
  'lane-change': (frame, {language}) => {
    const lane = cityReview[language].lane, parts: string[] = []
    const a = frame.rearAmbulance
    if (a) parts.push(a.passedAt !== null ? lane.passed : a.braking ? lane.braking : lane.approaching)
    if (frame.zipper) {
      const firstAhead = frame.z > frame.trafficZ
      const followerBehind = frame.z < frame.zipper.followerZ
      parts.push('E30', firstAhead && followerBehind ? lane.between : firstAhead ? lane.behind : lane.ahead)
    }
    if (frame.busLane) {
      const stage = busLaneStage(frame)
      parts.push(stage === 'before' ? lane.beforeBus : stage === 'after' ? lane.afterBus : lane.activeBus)
    }
    return parts
  },
  parking: (frame, {language, parkingChecks}) => [parkingMoment(frame, language, parkingChecks?.arrival)],
  street: (frame, {language}) => {
    const lights = lightsAt(frame.junction, frame.tick)
    const copy = cityCueText[language]
    return lights ? [copy.signal, copy.lights[lights.player]] : []
  },
  'left-turn': (frame, {language}) => [frame.signalOffsetSeconds !== undefined && turnLightCaption(frame, language)],
}

function entryCaption(speed: number, {index, entryChecks, peltotieChecks}: CaptionContext) {
  const moment = (entryChecks ?? peltotieChecks)?.labels.get(index)
  return [Math.round(speed * 3.6) + ' km/h', moment]
}

function captionFor(frame: Session, context: CaptionContext): string[] {
  const caption = replayCaptions[frame.world] as Caption<World> | undefined
  return (caption?.(frame, context) ?? []).filter((part): part is string => !!part)
}

function comparisonDrive(source:Recording,end:Session,language:LessonLanguage) {
  if(end.world==='lane-change') {
    const record=laneChangeExample(source)
    return record && {record,...laneChangeComparison(end,language)}
  }
  if(end.world==='departure') {
    const record=departureExample(source)
    const copy=curbDepartureText[language]
    return record && {record,title:copy.comparison,note:copy.compareHelp}
  }
  if(end.world==='roundabout') {
    const record=roundaboutExample(source)
    const copy=roundaboutReplayText[language]
    return record && {record,title:copy.comparison,note:end.dual ? copy.laneHelp : copy.entryHelp}
  }
  if(end.world==='left-turn') {
    const record=leftTurnExample(source)
    const copy=leftTurnReplayText[language]
    return record && {record,title:copy.comparison,note:end.signalOffsetSeconds===undefined ? copy.gapHelp : copy.arrowHelp}
  }
  if(end.world==='cycle-turn') {
    const record=cycleTurnExample(source)
    const copy=cycleTurnReplayText[language]
    return record && {record,title:copy.comparison,note:copy.compareHelp}
  }
  if(end.world==='crossing') {
    const record=crossingExample(source)
    const copy=crossingReplayText[language].comparison
    const note=crossings.scenarios[end.crossing].stoppedVan ? copy.van : end.glass ? copy.glass :
      end.season ? copy.season : end.runStartedAt!==undefined ? copy.child : copy.open
    return record && {record,title:copy.title,note}
  }
  if(end.world==='street') {
    const record=yieldExample(source)
    const copy=junctionPractice[language]
    const {junction}=end
    const note=junction==='stop' || junction==='yield' || junction==='winterYield' || junction==='rainYield'
      ? copy.signedHelp[junction] : copy.comparisonHelp
    return record && {record,title:copy.comparison,note}
  }
}

export function createReview(redraw: () => void, activateAudio: () => void, horn: (pressed: boolean) => void, siren: (state?: Session) => void) {
  let playback: ReplayFrames | undefined
  let pitches = new Float32Array()
  const frameAt = (index: number) => playback!.at(index)!
  let recording: Recording
  let assessment: ReturnType<typeof assess>
  // Keep the row index across comparison replays, which rebuild the assessment.
  let selectedIndex: number | undefined
  let markedRow: HTMLElement | null = null
  let cursor = new ReplayCursor(0)
  let eventJump:number|null=null
  const retryStart = el('retry-start')
  let replayLanguage: LessonLanguage = 'fi'
  let entryChecks:ReturnType<typeof groupRoadMoments>|undefined
  let cityChecks:ReturnType<typeof groupRoadMoments>|undefined
  let peltotieChecks:ReturnType<typeof peltotieReplay>|undefined
  let parkingChecks:ReturnType<typeof parkingReplay>|undefined
  let handlingChecks:ReturnType<typeof handlingReplay>|undefined
  let driver = false
  let clock:ReturnType<typeof timelineClock>
  const seek = el('replay-seek')
  const minute = el('replay-minute') as HTMLSelectElement
  const seekStatus = el('replay-seek-status')
  const speed = el('replay-speed') as HTMLSelectElement
  const lead = el('replay-lead') as HTMLButtonElement
  const previousMoment=el('previous-moment'), nextMoment=el('next-moment'), momentStatus=el('moment-status')
  let moments:ReturnType<typeof replayMoments>
  function prepareTimeline(last:number) {
    cursor = new ReplayCursor(last)
    timeline.max = String(last)
    clock = timelineClock(last,replayLanguage)
    speed.setAttribute('aria-label',clock.labels.speed)
    speed.title = clock.labels.speed
    speed.replaceChildren(...[0.25,0.5,1,2].map(rate =>
      new Option(rate.toLocaleString(replayLanguage)+'×',String(rate),rate===1,rate===1)))
    seek.hidden = !clock.long
    seekStatus.textContent = ''
    minute.replaceChildren()
    if (!clock.long) return
    const {jump,back,forward} = clock.labels
    minute.setAttribute('aria-label',clock.labels.minute)
    minute.title = clock.labels.minute
    const prompt = new Option(jump,'')
    prompt.disabled = true
    minute.add(prompt)
    for (let tick=0; tick<=last; tick+=minuteTicks) {
      minute.add(new Option(tick/minuteTicks+':00',String(tick)))
    }
    for (const [id,label] of [['replay-back',back],['replay-forward',forward]]) {
      const button = el(id)
      button.title = label
      button.setAttribute('aria-label',label)
    }
  }
  const replayGuide=createReplayGuide((tick,view)=>{
    if(view) driver=view==='driver'
    seekTo(tick)
    explainReplayEvent()
  },redraw)

  function explainReplayEvent() {
    const end = playback!.last
    const junctionIncident = end.world === 'street' && (end.turner || end.tram || end.junction==='emergency' ||
      end.junction==='empty' || end.junction==='priority' || end.junction==='stop' || junctions[end.junction].control==='B5' ||
      junctions[end.junction].control==='signals' || end.junction==='right')
    if (!junctionIncident && !['crossing','cycle-turn','left-turn','roundabout','departure','lane-change','narrow-street','school'].includes(end.world)) return
    const panel = el('drive-panel'), guide = el('junction-guide')
    const phase = el('junction-phase')
    phase.focus({preventScroll:true})
    // On desktop only the controls should scroll. On phones the sticky road
    // view occupies the top of the document's scroll area.
    if (getComputedStyle(panel).overflowY === 'auto') {
      panel.scrollTop += guide.getBoundingClientRect().top - panel.getBoundingClientRect().top - 12
    } else guide.scrollIntoView({block:'start'})
  }

  function update(passedHorn = false) {
    const {tick:index,playing,target} = cursor
    // Keep an explicit selection through camera changes and the lead-up
    // back to that frame, but not after playback moves past it.
    const finding = selectedIndex === undefined ? undefined : assessment.events[selectedIndex]
    if (finding && finding.tick !== index && finding.tick !== target) selectedIndex = undefined
    const row = selectedIndex === undefined ? null : document.getElementById('rule-event-' + selectedIndex)
    if (row !== markedRow) {
      markedRow?.removeAttribute('aria-current')
      row?.setAttribute('aria-current','true')
      momentStatus.textContent = row?.textContent ?? ''
      markedRow = row
    }
    timeline.value = String(index)
    if(previousMoment.ariaDisabled!==String(index===0)) previousMoment.ariaDisabled=String(index===0)
    if(nextMoment.ariaDisabled!==String(index===moments.last)) nextMoment.ariaDisabled=String(index===moments.last)
    const frame = frameAt(index)
    replayGuide.update(frame,driver,replayLanguage)
    horn(playing && (!!frame.horn || passedHorn))
    siren(playing ? frame : undefined)
    const parts = captionFor(frame, {index, language: replayLanguage, cityChecks:cityChecks?.labels, entryChecks, peltotieChecks, parkingChecks, handlingChecks})
    const time = clock.at(index)
    let accessible = time.accessible
    if (recording.assisted?.length && index>0) {
      const copy=ruralSkipText[replayLanguage]
      const driverLabel=assistedAt(recording.assisted,index) ? copy.game : copy.learner
      parts.push(driverLabel)
      accessible+=' · '+driverLabel
    }
    el('timestamp').textContent = time.display + parts.map(part => ' · ' + part).join('')
    if (timeline.getAttribute('aria-valuetext') !== accessible) timeline.setAttribute('aria-valuetext',accessible)
    if (clock.long) {
      const target = index % minuteTicks === 0 ? String(index) : ''
      if (minute.value !== target) minute.value = target
    }
    const reviewCopy = assessmentText[replayLanguage]
    lead.disabled = index === 0 && target === undefined
    const label = target === undefined ? clock.labels.lead :
      clock.labels.returnTo+' '+replayTime(target,replayLanguage,clock.long)
    if (lead.textContent !== label) lead.textContent = label
    play.textContent = playing ? reviewCopy.pause : reviewCopy.play
    camera.textContent = driver ? reviewCopy.overhead : reviewCopy.cockpit
    redraw()
  }
  function seekTo(tick:number, announce=false, eventIndex?:number) {
    selectedIndex = eventIndex
    if (eventIndex === undefined) momentStatus.textContent = ''
    cursor.seek(tick)
    update()
    seekStatus.textContent = announce ? timeline.getAttribute('aria-valuetext') : ''
  }
  function inspectEvent(tick:number,eventIndex?:number) {
    if (cityChecks || parkingChecks || entryChecks?.overhead.has(tick) || handlingChecks?.overhead.has(tick)) driver=false
    seekTo(tick,false,eventIndex)
    explainReplayEvent()
  }
  function stepMoment(direction:-1|1) {
    const moment=moments.step(cursor.tick,direction)
    if(!moment) return
    if(moment.view) driver=moment.view==='driver'
    seekTo(moment.tick)
    momentStatus.textContent=replayTime(moment.tick,replayLanguage,clock.long,2)+' · '+moment.label
    momentStatus.scrollIntoView({block:'nearest'})
  }
  previousMoment.addEventListener('click',()=>stepMoment(-1))
  nextMoment.addEventListener('click',()=>stepMoment(1))
  function inspectLights(tick:number) {
    driver = true
    seekTo(tick,true)
    timeline.focus()
  }
  timeline.addEventListener('input', () => seekTo(timeline.valueAsNumber))
  el('replay-back').addEventListener('click', () => seekTo(cursor.tick-10*HZ,true))
  el('replay-forward').addEventListener('click', () => seekTo(cursor.tick+10*HZ,true))
  minute.addEventListener('change', () => {
    if (minute.value !== '') seekTo(Number(minute.value),true)
  })
  function playbackChanged() {
    if (selectedIndex === undefined) momentStatus.textContent = ''
    if (cursor.playing) activateAudio()
    seekStatus.textContent = ''
    update()
  }
  play.addEventListener('click', () => {
    cursor.toggle()
    playbackChanged()
  })
  lead.addEventListener('click', () => {
    cursor.leadUp()
    playbackChanged()
    if (!cursor.playing) seekStatus.textContent = timeline.getAttribute('aria-valuetext')
  })
  camera.addEventListener('click', () => {
    driver = !driver
    update()
  })
  jump.addEventListener('click', () => {
    const end = playback!.last
    if(end.world==='departure' || end.world==='lane-change' || (end.world==='course' && end.cornerRun)) driver=false
    seekTo((end.world === 'course' ? end.cornerRun?.entry?.tick ?? end.avoidanceStart?.tick : null) ?? eventJump ?? (end.world === 'course' ? end.braking?.startTick : null) ?? 0)
    explainReplayEvent()
  })
  el('rut-change').addEventListener('click', () => {
    const end = playback!.last
    const tick = end.world === 'course' ? end.cornerRun?.ruts?.firstChange : null
    if (tick == null) return
    seekTo(tick)
  })
  observations.addEventListener('change', () => {
    if (observations.value === '') return
    const position = Number(observations.value)
    driver = !parkingChecks?.overhead.has(position) && !entryChecks?.overhead.has(position) && !cityChecks?.overhead.has(position) && !handlingChecks?.overhead.has(position)
    observations.selectedIndex = 0
    seekTo(position)
    const end=playback!.last
    if (end.world==='school' || end.world==='departure' || end.world==='lane-change' || (end.world==='street' && end.junction==='empty')) explainReplayEvent()
  })
  function loadReplay(record: Recording, at?: number | RatedEvent, savedReport?: ReturnType<typeof assess>, retry?:RetryControls, language: LessonLanguage = 'fi', exampleCar?:string) {
    replayLanguage = language
    // Analyse every tick once, then keep only keyframes for playback.
    const frames = reconstruct(record)
    const end = frames[frames.length - 1]
    const guideChecks=replayGuide.open(frames,language,record.inputs,exampleCar)
    recording = record
    assessment = savedReport ?? assess(end, 'fi', retry?.fromTick)
    const copy = assessmentText[language]
    const toolbar = el('replay-tools')
    toolbar.lang = language
    toolbar.setAttribute('aria-label', copy.replayControls)
    timeline.labels![0].textContent = copy.timeline
    el('own-car-label').textContent = exampleCar ?? copy.ownCar
    // Route guides snapshot the checks when grouping their own moments by tick.
    const controls = replayControls(frames,language)
    const hasControls = controls.length > 0
    const gazeChecks = observationLog(frames).map(({tick,gaze}) => ({tick,label:cockpitGaze[language][gaze]}))
    const checks = hasControls ? gazeChecks.concat(controls).sort((a,b) => a.tick-b.tick) : gazeChecks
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
    const signedChecks=end.world==='signposted' ? groupRoadMoments(guideChecks,checks) : undefined
    if(signedChecks) observations.labels![0].textContent=signGuideText[language].title
    const schoolChecks=end.world==='school' ? groupRoadMoments(guideChecks,checks) : undefined
    if(schoolChecks) observations.labels![0].textContent=schoolZoneText[language].observations
    if (end.world==='narrow-street') {
      const copy=narrowStreetText[language]
      observations.labels![0].textContent=copy.observations
      checks.push(...guideChecks)
      checks.sort((a,b)=>a.tick-b.tick)
    }
    cityChecks=end.world==='kallio' || end.world==='kamppi' || end.world==='city-drive' || end.world==='departure' || end.world==='lane-change' || end.world==='bus-stop' ? groupRoadMoments(guideChecks,checks) : undefined
    if(end.world==='departure') observations.labels![0].textContent=curbDepartureText[language].observations
    if(end.world==='lane-change') observations.labels![0].textContent=laneChangeHeading(end,language)
    if(end.world==='bus-stop') observations.labels![0].textContent=cityReview[language].bus.observations
    if(end.world==='roundabout' && end.dual) {
      const ring = residentialReview[language]
      observations.labels![0].textContent=ring.laneObservations
      checks.push(...guideChecks)
      checks.sort((a,b)=>a.tick-b.tick)
    }
    parkingChecks=end.world==='parking' ? parkingReplay(frames,checks,language) : undefined
    if (parkingChecks) observations.labels![0].textContent=parkingChecks.heading
    if (record.assisted?.length) {
      const labels=ruralSkipText[language]
      for (const [first,last] of record.assisted) {
        checks.push({tick:first,label:labels.begin})
        if (last<record.inputs.length) checks.push({tick:last+1,label:labels.takeover})
      }
    }
    const tourChecks=end.world==='rural-tour' ? ruralTourReplay(end,frames,checks,language,guideChecks) : undefined
    if (tourChecks) observations.labels![0].textContent=record.assisted?.length ? ruralSkipText[language].log : tourChecks.heading
    if ('rain' in end && end.rain) {
      const visibility=visibilityText[language]
      observations.labels![0].textContent = visibility.wiperLog
      let active = false
      for (const frame of frames) {
        if ('rain' in frame && frame.rain && active !== frame.rain.wipers) {
          active = frame.rain.wipers
          checks.push({tick:frame.tick,label:active ? visibility.wipersStarted : visibility.wipersOff})
        }
      }
      checks.sort((a,b) => a.tick-b.tick)
    }
    const examChecks=end.world==='exam-road' ? groupRoadMoments(guideChecks,checks) : undefined
    if(examChecks) observations.labels![0].textContent=residentialExamText[language].title
    const freeChecks=end.world==='free-drive' ? groupRoadMoments(guideChecks,checks) : undefined
    if(end.world==='free-drive') observations.labels![0].textContent=cyclePractice(end.scenarioId)?.text[language].title ?? freeGuideText[language].title
    const parked=end.world==='course'?end:null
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
      checks.push(...guideChecks)
      checks.sort((a,b)=>a.tick-b.tick)
    }
    const motorwayChecks=end.world==='motorway' ? groupRoadMoments(guideChecks,checks) : undefined
    if(motorwayChecks) observations.labels![0].textContent=ruralReview[language].checks
    peltotieChecks=end.world==='overtaking' ? peltotieReplay(end,guideChecks,checks,language) : undefined
    if (peltotieChecks) observations.labels![0].textContent=peltotieChecks.heading
    if (end.world === 'street' && end.traffic.some(a => a.ambulance)) {
      const text = junctionPractice[language]
      observations.labels![0].textContent = text.ambulanceEvents
      const cleared = frames.find(frame => frame.world === 'street' && frame.traffic.some(a => a.ambulance && ambulanceCleared(a,frame.x)))
      if (cleared) checks.push({tick:cleared.tick,label:text.ambulancePassed})
      checks.sort((a,b) => a.tick-b.tick)
    }
    if(end.world==='shared-street') {
      observations.labels![0].textContent=sharedStreetReplayText[language].observations
      checks.push(...guideChecks)
      checks.sort((a,b)=>a.tick-b.tick)
    }
    if (end.world === 'roadworks') {
      const text=roadworksText[language]
      observations.labels![0].textContent = text.events
      checks.push(...guideChecks)
      checks.sort((a,b) => a.tick-b.tick)
    }
    if (end.world === 'railway') {
      observations.labels![0].textContent = end.train ? railwayText[language].events : railwayReplayText[language].events
      checks.push(...guideChecks)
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
      const brake = frames.find(frame => startedBraking(record.inputs,frame.tick))
      if (brake) checks.push({tick:brake.tick,label:text.brake})
      checks.sort((a,b) => a.tick-b.tick)
    }
    if (end.world==='cycle-turn' || end.world==='left-turn') {
      const turn=end.world==='cycle-turn' ? cycleTurnReplayText : leftTurnReplayText
      observations.labels![0].textContent=turn[language].observations
      checks.push(...guideChecks)
      checks.sort((a,b)=>a.tick-b.tick)
    }
    if (end.world === 'crossing' && guideChecks.length) {
      const text=crossingPracticeText[language]
      observations.labels![0].textContent = end.season ? text.surface :
        crossings.scenarios[end.crossing].stoppedVan ? screenedCrossingText[language].observations : text.events
    }
    const nightChecks=end.world==='night-road' ? groupRoadMoments(guideChecks,checks) : undefined
    if(nightChecks) observations.labels![0].textContent=nightGuideText[language].title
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
    if (hasControls && !parked?.exit) observations.labels![0].textContent = copy.controls
    if(end.world==='kamppi' || end.world==='city-drive' || end.world==='kallio') observations.labels![0].textContent=copy.controls
    entryChecks=end.world==='rural-entry' ? groupRoadMoments(guideChecks,checks) : undefined
    if (entryChecks) observations.labels![0].textContent=ruralReview[language].entryChecks
    handlingChecks=end.world==='course' && (end.drill==='inspection' || isHandlingPractice(end.variant) || isRiskCourse(end.drill))
      ? handlingReplay(end,frames,record.inputs,checks,language) : undefined
    // When the drive includes dashboard controls, keep their broader accessible label.
    if (handlingChecks && !hasControls) observations.labels![0].textContent=handlingChecks.heading
    if(end.world==='crossing' && guideChecks.length) cityChecks=groupRoadMoments(guideChecks,checks)
    const grouped=cityChecks?.labels ?? freeChecks?.labels ?? examChecks?.labels ?? nightChecks?.labels ?? signedChecks?.labels ?? schoolChecks?.labels ?? motorwayChecks?.labels ?? entryChecks?.labels ?? peltotieChecks?.labels ?? tourChecks?.labels ?? parkingChecks?.labels ?? handlingChecks?.labels
    const labels=grouped ?? (hasControls ? groupRoadMoments([],checks).labels : undefined)
    const options=labels ? Array.from(labels,([tick,label])=>({tick,label})) : checks
    observations.replaceChildren(new Option(options.length ? copy.seekCheck : copy.noChecks, ''))
    for (const {tick,label} of options) observations.add(new Option(replayTime(tick,language) + ' · ' + label,String(tick)))
    observations.disabled = !options.length
    prepareTimeline(frames.length - 1)
    playback = ReplayFrames.fromFrames(record, frames)
    pitches = pitchTrack(frames)
    const start = retry?.fromTick, history = driveHistoryText[language]
    const seekStart = retry?.clipId ? history.clip.seekRetry : history.seekRetry
    const findings=language==='fi' ? assessment.events : translateSavedAssessment(assessment,end,language).events
    moments=replayMoments(frames.length-1,language,
      findings.map(({tick,title})=>({tick,label:title})),replayGuide.positions,options,
      start===undefined ? [] : [{tick:start,label:seekStart}])
    previousMoment.textContent='‹ '+moments.copy.previous
    nextMoment.textContent=moments.copy.next+' ›'
    momentStatus.textContent=''
    retryStart.hidden = start === undefined
    retryStart.textContent = start === undefined ? '' : seekStart+' · '+replayTime(start,language)
    retryStart.onclick = start === undefined ? null : () => seekTo(start)
    const conflict = end.world === 'cycle-turn' ? cycleTurnConflictTick(end,start)
      : end.world === 'crossing' || end.world === 'roundabout' ? end.events.find(event=>event.tick>(start ?? 0) && event.rule!=='speed')?.tick
      : end.world === 'departure' ? departureIncidentTick(end,start)
      : end.world === 'left-turn' ? leftTurnIncidentTick(end,start)
      : end.world === 'narrow-street' ? narrowIncidentTick(end,start) : undefined
    const mistake = end.world === 'street' ? junctionMistakeTick(end,start) : conflict ?? end.eventTick
    eventJump = start === undefined || end.world==='street' ? mistake : conflict ?? attemptEvents({assessment,retryFromTick:start})
      .reduce<number|null>((first,event)=>first===null || event.tick<first ? event.tick : first,null)
    const brakeJump = end.eventTick === null && end.world === 'course' && end.braking?.startTick != null
    const avoidanceJump = end.world === 'course' && !!end.avoidanceStart
    el('rut-change').hidden = !(end.world === 'course' && end.cornerRun?.ruts?.firstChange != null)
    const cornerJump = end.world === 'course' && !!end.cornerRun?.entry
    const risk = riskReview[language]
    el('rut-change').textContent = risk.rutChange
    jump.textContent = cornerJump ? risk.jumpCorner : avoidanceJump ? risk.jumpAvoidance : brakeJump ? risk.jumpBrake :
      start === undefined ? copy.seekError : history.seekNew
    jump.hidden = eventJump === null && !brakeJump && !avoidanceJump && !cornerJump
    const position = typeof at === 'object' ? assessment.events.indexOf(at) : -1
    selectedIndex = position < 0 ? undefined : position
    cursor.seek(typeof at === 'number' ? at : at?.tick ?? start ?? (mistake ?? 0) - 2 * HZ)
    driver = end.world==='course' && end.drill==='inspection'
    return end
  }

  return {
    replayGuide,
    inspectLights,
    inspectFinding(index:number) {
      const event = assessment.events[index]
      if (event) inspectEvent(event.tick,index)
    },
    focusSavedEvent() {
      const end=playback!.last
      if (end.world==='departure' || end.world==='lane-change' || (end.world==='street' && (end.turner || end.tram || end.junction==='emergency' ||
        end.junction==='empty' || end.junction==='priority' || junctions[end.junction].control==='B5'))) explainReplayEvent()
      else play.focus()
    },
    open(record: Recording, at?: number | RatedEvent, savedReport?: ReturnType<typeof assess>, retry?:RetryControls, language: LessonLanguage = 'fi', exampleCar?:string) {
      const loadOriginal = () => loadReplay(record, at, savedReport, retry, language, exampleCar)
      const end = loadOriginal()
      const start = retry?.fromTick
      const compare = el('compare-junction'), note = el('comparison-note')
      const demo = comparisonDrive(record,end,language)
      note.textContent = ''
      compare.hidden = !demo
      compare.onclick = null
      if (demo) {
        const labels = junctionPractice[language]
        compare.textContent = labels.compare
        // Swap only the timeline and guide. Keep the report and its retry actions intact.
        compare.onclick = function watchExample() {
          const title = el('title'), description = el('description')
          cursor.pause()
          const original = { cursor, driver, selectedIndex, rate:speed.value, title:title.textContent,
            description:description.textContent, moment:momentStatus.textContent }
          loadReplay(demo.record, 0, undefined, undefined, language, labels.exampleCar)
          speed.value = original.rate
          description.textContent = labels.example
          el('feedback').hidden = true
          title.textContent = demo.title
          note.textContent = demo.note
          compare.textContent = exampleCar ? labels.backToExample : labels.backToReplay
          compare.onclick = () => {
            loadOriginal()
            cursor = original.cursor
            driver = original.driver
            selectedIndex = original.selectedIndex
            speed.value = original.rate
            momentStatus.textContent = original.moment
            title.textContent = original.title
            description.textContent = original.description
            el('feedback').hidden = false
            note.textContent = ''
            compare.textContent = labels.compare
            compare.onclick = watchExample
            update()
            compare.focus()
            compare.scrollIntoView({block:'nearest'})
          }
          cursor.toggle()
          playbackChanged()
          compare.focus()
          compare.scrollIntoView({block:'nearest'})
        }
      }
      feedback(end, {seek:inspectEvent}, record, language, retry && {...retry,playback},
        savedReport ?? (language === 'fi' ? assessment : undefined))
      showFogLightAdvice(end,language,start,inspectLights)
      update()
    },
    reportContext(language: LessonLanguage) {
      cursor.pause()
      update()
      const displayEvents = language === 'fi' ? undefined : translateSavedAssessment(assessment, playback!.last, language).events
      const selectedFinding = selectedIndex === undefined ? undefined : assessment.events[selectedIndex]
      return { record: recording, tick: cursor.tick, events: assessment.events, displayEvents, selectedFinding }
    },
    pause() {
      if (cursor.playing) { cursor.pause(); update() }
    },
    advance(secondsElapsed: number) {
      if (!cursor.playing) return
      const first = cursor.tick + 1
      cursor.advance(secondsElapsed, Number(speed.value))
      if (cursor.playing && cursor.tick < first) return
      let passedHorn = false
      for (let i = first; i < cursor.tick; i++) passedHorn ||= !!frameAt(i).horn
      update(passedHorn)
      if (!cursor.playing) seekStatus.textContent = timeline.getAttribute('aria-valuetext')
    },
    frameAt(tick: number) { return playback?.at(tick) },
    get recording() { return recording },
    get state() { return frameAt(cursor.tick) },
    get playing() { return cursor.playing },
    get pitch() { return pitches[cursor.tick] },
    get head() { return recording.inputs[cursor.tick - 1]?.head },
    get camera(): 'above' | 'driver' { return driver ? 'driver' : 'above' },
  }
}
