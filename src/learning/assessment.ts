import { manualReview } from '../content/manual-driving-review'
import { roundaboutNavigation } from '../sim/roundabout-navigation'
import { examFile, examVariants } from '../content/exam-scenarios'
import { roadScenarios } from '../content/road-scenarios'
import type { Session } from '../sim/replay'
import { junctionRules, junctions, scenario } from '../sim/intersection'
import { crossings } from '../sim/crossing'
import type { SpeedEvent } from '../sim/posted-speed'
import { nightRoad } from '../sim/night-road'
import type { ClosePass } from '../sim/collisions'
import { cycleTurn } from '../sim/cycle-turn'
import { leftTurn } from '../sim/left-turn'
import { curbDepartureText } from '../content/curb-departure-text'
import { departure } from '../sim/departure'
import {exitConfig} from '../sim/vehicle-exit'
import {exitRule,previousExitRule} from './vehicle-exit-feedback'
import {examRoadText} from '../content/exam-road-text'
import { inspectionPart, inspectionText } from '../content/inspection-language'
import { inspectionReading } from '../sim/technical-inspection'
import { ruralTour,ruralRoad } from '../sim/rural-tour'
import { ruralTourText } from '../content/rural-tour-text'
import { detour, signposted } from '../sim/signposted'
import { cycleCrossingId, cycleCrossingText, unsignedCycleId, unsignedCycleText } from '../content/cycle-crossing-practice'
import { kallioText } from '../content/kallio-approach'
import { queueDistance, queueText, stationCarLabels, stationChangeText, stationFork, stationSpeedLimit, stationText } from '../content/kamppi-station'
import { cityDriveText, cityRoute, streetIn } from '../content/city-drives'
import { laneAt } from '../content/city-route'
import { kallioYieldText, signedCrossingText } from '../content/kallio-crossings'
import { kallioTurnBans, lanePositionTip, lateTurnChecks, recordedKallioRoute, plannedText, streetName, turnCheckTiming, turnPositionText } from '../content/kallio-route-drive'
import { freeSignalEvidence, turnSignalTiming } from '../content/turn-signal-feedback'
import { speedReading } from '../content/speed-feedback'
import { turnBanRule, turnBanText } from '../content/kallio-turn-ban'
import type { TurnObservationFault } from '../sim/observation'
import { HZ } from '../sim/vehicle'
import type { SignalFault } from '../sim/turn-signal'
import { freeCyclePassText, freeCycleStrength, freePositionTips, freeTurnObservationText, freeCarPassText, freeSignalText, freeSpeedEvidence, freeText } from '../content/free-driving'
import { overtaking } from '../sim/overtaking'
import { motorway } from '../content/motorway-road'
import { ruralEntry } from '../sim/rural-entry'
import { parkingRule, previousParkingFeedback } from './parking-feedback'
import { sharedStreet, type SharedStreetState } from '../sim/shared-street'
import { ruleReviewDates } from '../content/law-reviews'
import { roadworks } from '../sim/roadworks'
import { railway } from '../sim/railway'
import { busStop } from '../sim/bus-stop'
import { laneChange } from '../sim/lane-change'
import { narrowStreet } from '../sim/narrow-street'
import { roundabout } from '../sim/roundabout-road'
import { schoolText, schoolZone } from '../sim/school-zone'
import { schoolSpeedLabel, schoolZoneText } from '../content/school-zone-text'
import { emptyScanSummary, junctionReplayText, winterScanSummary } from '../content/junction-replay-text'
import { drills, missingChecks, uncheckedMirrors, type Cabin } from '../sim/practice'
import { cockpitGaze } from '../content/cockpit-language'
import { assessmentText, handlingStrengths, reverseFinding } from '../content/assessment-translations'
import { reverseCornerFailure } from '../content/handling-text'
import { steeringFinding } from '../content/steering-feedback'
import { bendFinding } from '../content/bend-feedback'
import { stoppingContact } from '../content/stopping-feedback'
import { turnFeedback } from '../content/three-point-text'
import { clearanceReading, junctionFeedback } from '../content/junction-feedback'
import { cityRule, cityStrengths, laneVariantStrengths, parkingVariantStrengths, previousCityFeedback, reviewedCityRule } from '../content/city-feedback'
import { previousRuralFeedback, reviewedRuralRule, ruralRule, ruralStrengths } from '../content/rural-feedback'
import { glareThreshold, nightRules, riskReview } from '../content/risk-feedback'
import { wildlifeStrengths } from '../content/night-driving-text'
import cityLessons from '../content/city-lessons.json'
import { previousResidentialFeedback, residentialRule, residentialStrengths } from '../content/residential-feedback'
import type { LessonLanguage } from '../content/lesson-translations'

import { areas, failingExamGrade, type Area } from './areas'
import type { FailurePackId } from '../content/failure-packs'
export { areas, type Area }
const [handling, others, anticipation, self] = areas
const cityTasks = new Set(cityLessons.flatMap(lesson => lesson.tasks))

export const severityGrades = { 'vaaratilanne': 1, 'vakava virhe': 2, 'virhe': 3, 'huomio': 4 } as const
type Severity = keyof typeof severityGrades
export type Grade = 1 | 2 | 3 | 4 | 5

interface Rule { title: string, tip: string, section: string, area: string, severity: string, lawCheckedOn?: string }
export interface RatedEvent extends Rule { tick: number, area: Area, severity: Severity, practicePack?: FailurePackId, practiceId?: string, titles?: Partial<Record<'sv'|'en',string>> }

function rated(tick: number, rule: Rule, suffix = ''): RatedEvent {
  const { area, severity } = rule
  if (!areas.some(item => item === area) || !Object.hasOwn(severityGrades, severity)) {
    throw new Error('Arviointitieto puuttuu säännöltä ' + rule.title)
  }
  return { ...rule, title: rule.title + suffix, tick, area: area as Area, severity: severity as Severity }
}

function withClearance(rule: Rule, pass?: ClosePass, language: LessonLanguage = 'fi') {
  return pass ? {...rule,tip:clearanceReading(pass,language)+' '+rule.tip} : rule
}

function reviewedJunction(key:keyof typeof junctionRules, control?:string, pass?:ClosePass, language:LessonLanguage = 'fi') {
  const rule = junctionRules[key]
  const copy = junctionFeedback[language]
  const labels: Partial<Record<keyof typeof junctionRules, Pick<Rule,'title' | 'tip'>>> = copy.rules
  const {title, tip:advice} = labels[key] ?? cityRule('shared',key,rule,language)
  const section=key==='yield' && (control==='B5' || control==='B6') ? junctionRules.yield.sections[control] : rule.section
  const tip=key==='yield' && control==='equal' ? copy.yieldRight+' '+advice : advice
  return {...withClearance({...rule,title,tip},pass,language),section,lawCheckedOn:ruleReviewDates.get('junction-rules.'+key)}
}

function reviewedCrossing(key:keyof typeof crossings.rules, pass?:ClosePass, language:LessonLanguage = 'fi') {
  const rule = residentialRule('crossing',key,crossings.rules[key],language)
  return {...withClearance(rule,pass,language),lawCheckedOn:ruleReviewDates.get('crossings.'+key)}
}

const signedLimitTip = {
  fi: 'Seuraa nopeusrajoitusmerkin lukemaa ja sovita vauhti ennen merkkiä.',
  sv: 'Läs hastighetsbegränsningsmärket och anpassa farten före märket.',
  en: 'Read the speed limit sign and adjust your speed before it.',
}

function sharedStreetEvent(s:SharedStreetState,event:SharedStreetState['events'][number],language:LessonLanguage) {
  const key=event.rule, rule=cityRule('shared-street',key,sharedStreet.rules[key],language)
  let section=rule.section
  if (key==='limit' && event.limitSign) section=sharedStreet.rules.limit.sections[event.limitSign]
  if ((key==='pace' || key==='blocked') && s.sign!=='E28') section=sharedStreet.rules[key].sections[s.sign]
  const lawCheckedOn=ruleReviewDates.get('shared-street.'+key)
  const {title,area,severity}=rule
  const tip=event.limitSign==='C32' ? signedLimitTip[language] : rule.tip
  return rated(event.tick,{title,tip,area,severity,section,...(lawCheckedOn && {lawCheckedOn})})
}

function courseEvent(tick: number, title: string, tip: string, area: Area, severity: Severity): RatedEvent {
  return { tick, title, tip, area, severity, section: 'Harjoitusradan tavoite' }
}

export function missingInspectionItems(cabin: Cabin, language: LessonLanguage) {
  const copy = assessmentText[language]
  return missingChecks(cabin).map(item => {
    if (item !== 'peilit' || !cabin.mirrors.length) return copy.checks[item]
    return uncheckedMirrors(cabin).map(id => cockpitGaze[language][id].toLocaleLowerCase(language)).join(', ')
  }).join(', ')
}

function schoolRule(key: keyof typeof schoolZone.rules, language: LessonLanguage,
  reading?:{speed?:number,limit?:number}, cautionSpeed = schoolZone.triggers.cautionSpeed) {
  const rule = schoolZone.rules[key]
  const text = language === 'fi' ? rule : examRoadText[language].schoolRules[key]
  let tip=schoolText(text.tip,cautionSpeed)
  if(reading?.speed!==undefined && reading.limit!==undefined) {
    const speed=schoolSpeedLabel(reading.speed,language,[reading.limit,cautionSpeed])
    tip=speed+' · '+schoolZoneText[language].sign+' '+reading.limit+' km/h. '+tip
  }
  return { ...rule, title:text.title, tip, lawCheckedOn:ruleReviewDates.get('school-zone.'+key) }
}

function turnSignalEvent(tick:number,fault:SignalFault,street:string,language:LessonLanguage) {
  const rule=reviewedRuralRule('signposted','signal',signposted.rules.signal,language)
  return rated(tick,{...rule,title:freeSignalText[language][fault]},street)
}

function speedFinding(e:SpeedEvent,practiceId:string,language:LessonLanguage) {
  const rule=reviewedRuralRule('signposted','speed',signposted.rules.speed,language)
  const tip=speedReading(e.speedKmh,e.limit,language)+' '+rule.tip
  return {...rated(e.tick,{...rule,tip}),practiceId}
}

function urbanSpeedRule(speedKmh:number,limit:number,language:LessonLanguage) {
  const rule=ruralRule('signposted','speed',signposted.rules.speed,language)
  return {...rule,tip:speedReading(speedKmh,limit,language)+' '+rule.tip,
    section:'8 § ja liite 3.3, C32 ja C34',lawCheckedOn:ruleReviewDates.get('urban.speed')}
}

function turnObservationEvent({tick,side,missed,checkedAt}:TurnObservationFault,suffix:string,language:LessonLanguage) {
  const rule=side==='left' ? cityRule('left-turn',missed,leftTurn.rules[missed],language)
    : {...residentialRule('turn',missed,cycleTurn.rules[missed],language),tip:freeTurnObservationText[language][missed]}
  const event=rated(tick,rule,suffix)
  if (checkedAt!==undefined) {
    event.title=lateTurnChecks[language][missed==='mirror' ? 'mirror' : side]+suffix
    event.tip=turnCheckTiming((checkedAt-tick)/HZ,language)+' '+event.tip
  }
  return event
}

function turnEvent(s: Extract<Session,{world:'left-turn'|'cycle-turn'}>, e: typeof s.events[number],
  rule: Rule, language: LessonLanguage, suffix = '') {
  // The protected turn uses the same signal rules as the other junctions.
  const family = e.rule === 'redLight' || e.rule === 'amberLight' ? 'junction-rules' : s.world
  const lawCheckedOn = ruleReviewDates.get(family+'.'+e.rule)
  const event = rated(e.tick,{...withClearance(rule,e.closePass,language),lawCheckedOn},suffix)
  return e.closePass ? {...event,practiceId:s.scenarioId} : event
}

export function eventsFor(s: Session, language: LessonLanguage = 'fi'): RatedEvent[] {
  switch (s.world) {
    case 'kamppi': return s.events.map(e=>{
      const t=stationText[language],suffix=' · '+(e.along>=stationFork ? t.station : t.street)
      const practiceId=s.scenarioId
      if (e.rule==='carNearMiss') {
        const rule={...junctionRules.nearMiss,...freeCarPassText[language],section:'Harjoituksen turvaväli toiseen autoon'}
        return {...rated(e.tick,withClearance(rule,e.closePass,language),' · '+stationCarLabels[language][e.carIndex]+suffix),practiceId}
      }
      if (e.rule==='change') return {...rated(e.tick,reviewedCityRule('lane-change',e.fault,laneChange.rules[e.fault],language),suffix),practiceId}
      if (e.rule==='contact' && s.change && s.change.phase!=='settled')
        return {...rated(e.tick,reviewedCityRule('lane-change','contact',laneChange.rules.contact,language),suffix),practiceId}
      if (e.rule==='blocked' || e.rule==='pedestrianContact' || e.rule==='nearMiss') {
        const key=e.rule==='blocked' ? 'yield' : e.rule==='pedestrianContact' ? 'contact' : 'nearMiss'
        return {...rated(e.tick,reviewedCrossing(key,e.closePass,language),suffix),practiceId}
      }
      if (e.rule==='gap') {
        const rule=ruralRule('motorway','gap',motorway.rules.gap,language)
        const tip=queueDistance(e,language)+'. '+rule.tip+' '+queueText[language].target
        return {...rated(e.tick,{...rule,tip,lawCheckedOn:ruleReviewDates.get('kamppi.gap')},suffix),practiceId}
      }
      if (e.rule==='contact') {
        const copy=queueText[language]
        return {...rated(e.tick,{title:copy.contact,tip:copy.tip,area:others,severity:'vaaratilanne',
          section:'3 ja 20 §',lawCheckedOn:ruleReviewDates.get('kamppi.contact')},suffix),practiceId}
      }
      if (e.rule==='redLight' || e.rule==='amberLight')
        return {...rated(e.tick,reviewedJunction(e.rule,undefined,undefined,language),suffix),practiceId}
      if (e.rule==='signal') return {...turnSignalEvent(e.tick,e.fault,' · '+t.station,language),practiceId}
      if (e.rule==='speed') return {...rated(e.tick,urbanSpeedRule(e.speedKmh,stationSpeedLimit,language),suffix),practiceId}
      return {...courseEvent(e.tick,t[e.rule],e.rule==='lane' ? t.tip : t.review,handling,e.rule==='kerb' ? 'vakava virhe' : 'virhe'),practiceId}
    })
    case 'city-drive': return s.events.map(e=>{
      const t=cityDriveText[language],route=cityRoute(s.scenarioId),practiceId=s.scenarioId
      const at=e.rule==='signal' || e.rule==='turnObservation' || e.rule==='lane' ? route.turns[e.turn] : laneAt(route,e.along)
      const suffix=' · '+streetIn(at,language)
      switch (e.rule) {
        case 'redLight':
        case 'amberLight': return {...rated(e.tick,reviewedJunction(e.rule,undefined,undefined,language),suffix),practiceId}
        case 'blocked': return {...rated(e.tick,reviewedCrossing('yield',e.closePass,language),suffix),practiceId}
        case 'pedestrianContact': return {...rated(e.tick,reviewedCrossing('contact',e.closePass,language),suffix),practiceId}
        case 'nearMiss': return {...rated(e.tick,reviewedCrossing('nearMiss',e.closePass,language),suffix),practiceId}
        case 'yield': {
          if (e.reason==='tram') return {...rated(e.tick,reviewedJunction('tramYield',undefined,undefined,language),suffix),practiceId}
          const rule=reviewedJunction('yield',e.reason==='sign' ? 'B5' : 'equal',undefined,language)
          return {...rated(e.tick,{...rule,title:t.forced[e.reason],tip:t.giveWay[e.reason]+'. '+t.yieldTip},suffix),practiceId}
        }
        case 'tramContact': return {...rated(e.tick,reviewedJunction('tramContact',undefined,undefined,language),suffix),practiceId}
        case 'carContact': return {...rated(e.tick,{title:queueText[language].contact,tip:t.carTip,area:others,severity:'vaaratilanne',
          section:'3 ja 20 §',lawCheckedOn:ruleReviewDates.get('kamppi.contact')},suffix),practiceId}
        case 'carNearMiss': {
          const rule={...junctionRules.nearMiss,...freeCarPassText[language],section:'Harjoituksen turvaväli toiseen autoon'}
          return {...rated(e.tick,withClearance(rule,e.closePass,language),suffix),practiceId}
        }
        case 'gap': {
          const rule=ruralRule('motorway','gap',motorway.rules.gap,language)
          const tip=queueDistance(e,language)+'. '+rule.tip+' '+queueText[language].target
          return {...rated(e.tick,{...rule,tip,lawCheckedOn:ruleReviewDates.get('kamppi.gap')},suffix),practiceId}
        }
        case 'speed': return {...rated(e.tick,urbanSpeedRule(e.speedKmh,e.limit,language),suffix),practiceId}
        case 'signal': return {...turnSignalEvent(e.tick,e.fault,suffix,language),practiceId}
        case 'turnObservation': {
          const {side,name}=route.turns[e.turn]
          return {...turnObservationEvent({rule:e.rule,side,missed:e.missed,tick:e.tick,street:name,position:s},suffix,language),practiceId}
        }
        case 'opposing': return {...rated(e.tick,{...reviewedRuralRule('signposted','lane',signposted.rules.lane,language),title:t.opposing,tip:t.back+'.'},suffix),practiceId}
        case 'reserved': return {...rated(e.tick,{...reviewedCityRule('lane-change','reserved',laneChange.rules.reserved,language),title:t.reserved,tip:t.reservedTip},suffix),practiceId}
        case 'lane': return {...courseEvent(e.tick,t.lane+suffix,t.laneTip[route.turns[e.turn].side],handling,'virhe'),practiceId}
        case 'kerb':
        case 'miss': return {...courseEvent(e.tick,t[e.rule]+suffix,t.review,handling,e.rule==='kerb' ? 'vakava virhe' : 'virhe'),practiceId}
      }
    })
    case 'kallio': {
      const t=(s.route ? plannedText : kallioText)[language]
      return s.events.map(e=>{
        if (e.rule==='turnBan') {
          const ban=kallioTurnBans.find(b=>b.id===e.restriction)!
          const streets=streetName(ban.from,language)+' → '+streetName(ban.to,language)
          const text=turnBanText[language]
          const straight=recordedKallioRoute(s).turnBans.find(b=>b.ban.id===e.restriction)?.straight
          const tip=text.rule+' '+(straight ? text.straight : text.right)
          return {...rated(e.tick,{...turnBanRule,title:text.title,tip},' · '+streets),practiceId:s.scenarioId}
        }
        if (e.rule==='carContact' || e.rule==='carNearMiss') {
          const rule=e.rule==='carContact' ? residentialRule('narrow','oncoming',narrowStreet.rules.oncoming,language) :
            withClearance({...junctionRules.nearMiss,...freeCarPassText[language],section:narrowStreet.rules.meetingSpace.section},e.closePass,language)
          const street=(language==='sv' && e.sv) || e.street || t.street
          const lawCheckedOn=ruleReviewDates.get(e.rule==='carContact'?'narrow-street.oncoming':'narrow-street.meetingSpace')
          return {...rated(e.tick,{...rule,lawCheckedOn},' · '+street),practiceId:s.scenarioId}
        }
        if (e.rule==='lane' || (e.rule==='speed' && 'speedKmh' in e)) {
          const rule=e.rule==='lane' ? {...reviewedRuralRule('signposted','lane',signposted.rules.lane,language),
            tip:lanePositionTip(e.over,language)} : urbanSpeedRule(e.speedKmh,e.limit,language)
          const street=(language==='sv' && e.sv) || e.street || t.street
          return {...rated(e.tick,rule,' · '+street),practiceId:s.scenarioId}
        }
        if (e.rule==='turnPosition') {
          const rule=reviewedCityRule('left-turn','position',leftTurn.rules.position,language)
          const copy=turnPositionText[language]
          const title=e.overlapsCentre ? copy.overlap : e.side==='left' ? rule.title : copy.rightFault
          const evidence=copy.evidence(Math.round(e.remaining),e.right.toLocaleString(language,{maximumFractionDigits:1}))
          const tip=evidence+' '+copy[e.side]
          const street=(language==='sv' && e.sv) || e.street
          return {...rated(e.tick,{...rule,title,tip},' · '+street),practiceId:s.scenarioId}
        }
        if (e.rule==='turnObservation') {
          const suffix=' · '+((language==='sv' && e.sv) || e.street)
          return {...turnObservationEvent(e,suffix,language),practiceId:s.scenarioId}
        }
        if (e.rule==='signal') {
          const street=(language==='sv' && e.sv) || e.street
          const event=turnSignalEvent(e.tick,e.signalFault,' · '+street,language)
          if (e.signalLeadTicks!==undefined) event.tip=turnSignalTiming(e.signalLeadTicks/HZ,language)+' '+event.tip
          return {...event,practiceId:s.scenarioId}
        }
        const site=e.crossingId===undefined ? undefined : s.pedestrians?.find(p=>p.site.id===e.crossingId)?.site
        const street=site && ((language==='sv' && site.sv) || site.street)
        if (e.rule==='cycleContact' || e.rule==='cycleNearMiss') {
          const rule=e.rule==='cycleContact' ? {...residentialRule('turn','contact',cycleTurn.rules.contact,language),
            section:'4 §',tip:unsignedCycleText[language].tip,lawCheckedOn:ruleReviewDates.get('kallio.cycleContact')} :
            withClearance({...junctionRules.nearMiss,...freeCyclePassText[language],section:'Harjoituksen turvaväli pyöräilijään'},e.closePass,language)
          return {...rated(e.tick,rule,' · '+street),practiceId:s.scenarioId}
        }
        const event=e.rule==='yield' || e.rule==='nearMiss' || e.rule==='contact'
          ? rated(e.tick,reviewedCrossing(e.rule,e.closePass,language),' · '+(street || t.street))
          : courseEvent(e.tick,t[e.rule],t.tip,handling,e.rule==='kerb' ? 'vakava virhe' : 'virhe')
        return {...event,...(site?.signId!==undefined && {tip:signedCrossingText[language].tip+' '+event.tip}),practiceId:s.scenarioId}
      })
    }
    case 'free-drive': return s.events.map(e => {
      const suffix = ' · '+e.street
      if (e.rule === 'yield') return {...rated(e.tick,reviewedJunction('yield','equal',undefined,language),suffix),practiceId:junctions.right.id}
      if (e.rule === 'stop' || e.rule === 'stopYield') {
        const rule=reviewedJunction(e.rule==='stop' ? 'stop' : 'yield','B6',undefined,language)
        return {...rated(e.tick,rule,suffix),practiceId:junctions.stop.id}
      }
      if (e.rule === 'speed' && e.limit!==undefined && e.speedKmh!==undefined) {
        const rule=reviewedRuralRule('signposted','speed',signposted.rules.speed,language)
        const excess=e.speedKmh-e.limit
        const over=excess<1 ? '< 1' : excess.toLocaleString(language,{maximumFractionDigits:1})
        const tip=freeSpeedEvidence[language](e.limit,over)+' '+rule.tip
        return {...rated(e.tick,{...rule,tip},suffix+' · '+e.limit+' km/h'),
          practiceId:signposted.scenarios.koskela.id}
      }
      if (e.rule === 'turnObservation') {
        return {...turnObservationEvent(e,suffix,language),practiceId:e.side==='left' ? leftTurn.scenarios.standard.id : cycleTurn.scenarios.standard.id}
      }
      if (e.rule === 'carNearMiss' || e.rule==='cycleNearMiss') {
        const cyclist=e.rule==='cycleNearMiss'
        const text=cyclist ? {...freeCyclePassText[language],section:'Harjoituksen turvaväli pyöräilijään'} : freeCarPassText[language]
        const rule={...junctionRules.nearMiss,...text}
        const event=rated(e.tick,withClearance(rule,e.closePass,language),suffix)
        return cyclist ? {...event,practiceId:s.scenarioId===unsignedCycleId ? unsignedCycleId : cycleCrossingId} : event
      }
      if (e.rule==='cycleYield' || e.rule==='cycleContact') {
        const key=e.rule==='cycleYield' ? 'yield' : 'contact'
        const rule=residentialRule('turn',key,cycleTurn.rules[key],language)
        const unsigned=s.scenarioId===unsignedCycleId
        const tip=unsigned ? unsignedCycleText[language].priority+' '+unsignedCycleText[language].tip :
          cycleCrossingText[language].priority+' '+rule.tip
        const section=unsigned ? '4 § ja 24 § 4 mom.' : '8 § ja liite 3.2, B7'
        const lawCheckedOn=ruleReviewDates.get('free-drive.'+(unsigned ? 'unsignedCycleContact' : e.rule))
        return {...rated(e.tick,{...rule,tip,section,lawCheckedOn},suffix),practiceId:unsigned ? unsignedCycleId : cycleCrossingId}
      }
      if (e.rule === 'walkerYield' || e.rule === 'walkerContact' || e.rule === 'walkerNearMiss') {
        const rule=e.rule === 'walkerYield' ? 'yield' : e.rule === 'walkerContact' ? 'contact' : 'nearMiss'
        const pass=e.rule === 'walkerNearMiss' ? e.closePass : undefined
        return {...rated(e.tick,reviewedCrossing(rule,pass,language),suffix),practiceId:crossings.scenarios.walking.id}
      }
      if (e.rule === 'signal') {
        const event=turnSignalEvent(e.tick,e.signalFault,suffix,language)
        if (e.timing) event.tip=freeSignalEvidence(e.timing,e.signalFault,language)+' '+event.tip
        return {...event,practiceId:signposted.scenarios.koskela.id}
      }
      if (e.rule === 'contact') {
        const copy = freeText[language]
        return rated(e.tick,{...junctionRules.collision,title:copy.contact,tip:copy.contactTip,section:'4 §',lawCheckedOn:ruleReviewDates.get('free-drive.contact')},suffix)
      }
      if (e.rule==='lane') {
        const rule=reviewedRuralRule('signposted','lane',signposted.rules.lane,language)
        const guidance=freePositionTips[language].lane
        const tip=e.over===undefined ? guidance : lanePositionTip(e.over,language,guidance)
        return rated(e.tick,{...rule,tip},suffix)
      }
      const rule=ruralRule('signposted',e.rule,signposted.rules[e.rule],language)
      return rated(e.tick,e.rule==='speed' ? {...rule,section:'Harjoituksen nopeusrajoitus'} : {...rule,tip:freePositionTips[language][e.rule]},suffix)
    })
    case 'night-road': return s.events.map(e => {
      const rule = nightRoad.rules[e.rule]
      const text = language === 'fi' ? rule : nightRules[language][e.rule]
      const tip=e.rule==='glare' ? text.tip+' '+glareThreshold(nightRoad.triggers.glareDistance,language) : text.tip
      return rated(e.tick,{...rule,title:text.title,tip,lawCheckedOn:ruleReviewDates.get('night-road.'+e.rule)})
    })
    case 'exam-road': {
      const events: RatedEvent[] = s.events.map(e => {
        const rule = e.rule === 'stop' ? reviewedJunction('stop', undefined, undefined, language) : e.rule === 'yield' || e.rule === 'contact' || e.rule === 'nearMiss'
          ? reviewedCrossing(e.rule, e.closePass, language) : schoolRule(e.rule, language, e, examFile.triggers.cautionSpeed)
        const practicePack = e.rule === 'stop' ? 'yielding' : e.rule === 'limit' || e.rule === 'children' ? 'speed' : 'crossing'
        return { ...rated(e.tick, rule, ' · ' + (e.at / 1000).toLocaleString(language) + ' km'), practicePack }
      })
      if (s.parking) {
        const depot = s.parking, offset = s.tick - depot.tick, copy = examRoadText[language]
        // The depot combines two tasks. Equal-severity findings are graded
        // by first occurrence, even if the exit task reports its errors first.
        for (const event of eventsFor(depot, language).sort((a,b) => a.tick - b.tick)) {
          let tip = event.tip
          if (event.tick === depot.uncheckedReverseTick && event.area === anticipation) {
            if (depot.sawMirror) tip = copy.reverseShoulder
            else if (depot.sawShoulder) tip = copy.reverseMirror
          }
          events.push({ ...event, tip, tick: offset + event.tick, practicePack: 'parking' })
        }
      }
      if (s.outcome === 'off-route') events.push(courseEvent(s.tick, language === 'fi' ? 'Saapumisruutu ohitettiin' : examRoadText[language].missedBay,
        language === 'fi' ? 'Pysähdy varikon keltaiseen ruutuun.' : examRoadText[language].stopInBay, handling, 'virhe'))
      return events
    }
    case 'street': {
      const copy = junctionFeedback[language]
      return s.events.map(e => {
        if (e.rule==='speed') return speedFinding(e,junctions[s.junction].id,language)
        const rule=reviewedJunction(e.rule, junctions[s.junction].control, e.closePass, language)
        if (e.scan) {
          rule.tip=emptyScanSummary(language,e.scan)+' '+rule.tip
          return rated(e.tick,rule,' · '+e.scan.street)
        }
        if (s.junction==='empty' && e.rule==='scan') rule.tip=emptyScanSummary(language,s)+' '+rule.tip
        if (s.junction==='winterYield' && (e.rule==='snowbank' || e.rule==='scan')) {
          rule.tip=winterScanSummary(language,s)+' '+rule.tip
        }
        if (s.fenceScan && e.rule==='scan' && !s.sawLeft) rule.tip=junctionReplayText[language].fence.missed
        return rated(e.tick,rule,
          (e.side ? ' · ' + copy[e.side] : '') + (s.flow && e.actor !== undefined ? ' · ' + copy.vehicle + ' ' + (e.actor+1) : ''))
      })
    }
    case 'school': return s.events.map(e => rated(e.tick, schoolRule(e.rule,language,e),
      e.rule === 'limit' ? ' · ' + e.limit + ' km/h' : ''))
    case 'narrow-street': return s.events.map(e => {
      if (e.rule==='speed') return speedFinding(e,s.scenarioId,language)
      const rule={...residentialRule('narrow',e.rule,narrowStreet.rules[e.rule],language),
        lawCheckedOn:ruleReviewDates.get(s.world+'.'+e.rule)}
      const n=(e.parkedIndex ?? 0)+1
      const suffix=e.parkedIndex===undefined ? '' : ' · '+(language==='fi' ? n+'. pysäköity auto' : language==='sv' ? 'parkerad bil '+n : 'parked car '+n)
      const row=rated(e.tick,withClearance(rule,e.closePass,language),suffix)
      return e.closePass ? {...row,practiceId:s.scenarioId} : row
    })
    case 'roundabout': return s.events.map(e => {
      if (e.rule==='speed') return speedFinding(e,s.scenarioId,language)
      const rule={...residentialRule('ring',e.rule,roundabout.rules[e.rule],language),
        lawCheckedOn:ruleReviewDates.get(s.world+'.'+e.rule)}
      if (e.closePass) return {...rated(e.tick,withClearance(rule,e.closePass,language)),practiceId:s.scenarioId}
      if (e.rule === 'exit') return rated(e.tick,{...rule,tip:roundaboutNavigation(s,undefined,language).destination})
      if (e.rule === 'early' && roundaboutNavigation(s).exitNumber === 3) {
        return rated(e.tick,residentialRule('ring','earlyThird',{...rule,title:'Poistumismerkki liian aikaisin',tip:'Näytä oikeaa vilkkua ohitettuasi toisen liittymän.'},language))
      }
      return rated(e.tick,rule)
    })
    case 'left-turn': return s.events.map(e => {
      if (e.rule==='speed') return speedFinding(e,s.scenarioId,language)
      const rule=cityRule(s.world,e.rule,leftTurn.rules[e.rule],language)
      const suffix=e.actor === undefined ? '' : language === 'fi' ? ' · ' + (e.actor + 1) + '. auto' : ' · ' + junctionFeedback[language].vehicle + ' ' + (e.actor + 1)
      return turnEvent(s,e,rule,language,suffix)
    })
    case 'cycle-turn': return s.events.map(e => {
      if (e.rule==='speed') return speedFinding(e,s.scenarioId,language)
      const rule = e.rule === 'solidLine' || e.rule === 'laneArrow' ? cityRule('shared',e.rule,cycleTurn.rules[e.rule],language)
        : residentialRule('turn',e.rule,cycleTurn.rules[e.rule],language)
      return turnEvent(s,e,rule,language)
    })
    case 'crossing': return s.events.map(e => e.rule==='speed' ? speedFinding(e,crossings.scenarios[s.crossing].id,language)
      : rated(e.tick, reviewedCrossing(e.rule,e.closePass,language)))
    case 'rural-tour': return s.events.map(e => ({
      ...rated(e.tick,reviewedRuralRule(s.world,e.rule,ruralTour.rules[e.rule],language),' · '+(e.patch===undefined ? ruralRoad(s).sections[e.section].name : ruralTourText[language].patches[e.patch])),
      practicePack: e.rule === 'lane' || e.rule === 'edge' ? 'handling' : e.rule === 'limit' || e.rule === 'roughSpeed' ? 'speed' : 'rural',
    }))
    case 'signposted': return s.events.map(e => ({
      ...rated(e.tick,reviewedRuralRule(s.world,e.rule,e.rule==='closed' ? detour.closedRule : signposted.rules[e.rule],language)),
      practicePack: e.rule === 'edge' || e.rule === 'lane' ? 'handling' : 'route',
    }))
    case 'overtaking': return s.events.map(e => rated(e.tick,reviewedRuralRule(s.world,e.rule,overtaking.rules[e.rule],language)))
    case 'motorway': return s.events.map(e => rated(e.tick,reviewedRuralRule(s.world,e.rule,motorway.rules[e.rule],language)))
    case 'rural-entry': return s.events.map(e => rated(e.tick,reviewedRuralRule(s.world,e.rule,ruralEntry.rules[e.rule],language)))
    case 'parking': return s.events.map(e => rated(e.tick,parkingRule(s,e.rule,language)))
    case 'shared-street': return s.events.map(e => sharedStreetEvent(s,e,language))
    case 'roadworks': return s.events.map(e => rated(e.tick,reviewedCityRule(s.world,e.rule,roadworks.rules[e.rule],language)))
    case 'railway': return s.events.map(e => rated(e.tick,reviewedCityRule(s.world,e.rule,railway.rules[e.rule],language)))
    case 'bus-stop': return s.events.map(e => {
      const rule=reviewedCityRule(s.world,e.rule,busStop.rules[e.rule],language)
      const row=rated(e.tick,withClearance(rule,e.closePass,language))
      return e.closePass ? {...row,practiceId:s.scenarioId} : row
    })
    case 'lane-change': return s.events.map(e => {
      const rule=reviewedCityRule(s.world,e.rule,laneChange.rules[e.rule],language)
      const row=rated(e.tick,withClearance(rule,e.closePass,language))
      return e.closePass ? {...row,practiceId:s.scenarioId} : row
    })
    case 'departure': {
      const copy=curbDepartureText[language]
      const events = s.events.map(e => {
        const rule=reviewedCityRule(s.world,e.rule,departure.rules[e.rule],language)
        const row=rated(e.tick,withClearance(rule,e.closePass,language))
        return e.closePass ? {...row,practiceId:s.scenarioId} : row
      })
      if (s.exit) events.push(rated(s.tick, {
        title: s.exit === 'kerb' ? copy.kerbEvent : copy.laneEvent,
        tip: copy.lineTip, section: 'Harjoituksen ajolinja',
        area: handling, severity: 'vakava virhe',
      }))
      return events
    }
    case 'course': {
      const copy = assessmentText[language]
      if (s.drill==='steering' || s.drill==='avoidance') {
        const fault=steeringFinding(s,language)
        return fault ? [courseEvent(s.tick,fault.title,fault.tip,handling,s.contact?'vakava virhe':'virhe')] : []
      }
      const events: RatedEvent[] = []
      const manualCopy = manualReview[language]
      if (s.manual?.hill?.rollbackTick != null) events.push(courseEvent(s.manual.hill.rollbackTick, manualCopy.rollback,
        manualCopy.rollbackTip, handling, 'virhe'))
      for (const tick of s.manual?.stalls ?? []) events.push(courseEvent(tick, manualCopy.stall,
        manualCopy.stallTip, handling, 'virhe'))
      if (s.exit) for (const event of s.exit.events) events.push({
        ...rated(event.tick,exitRule(s.exit,event,language)), practiceId:drills.exit.id,
      })
      for (const event of s.turn?.events ?? []) {
        const {title,tip}=turnFeedback(event,language)
        const area=event.rule==='mirror' || event.rule==='shoulder' ? anticipation : event.rule==='signal' ? others : handling
        events.push(courseEvent(event.tick,title,tip,area,'virhe'))
      }
      if (s.uncheckedReverseTick !== null) events.push(courseEvent(s.uncheckedReverseTick, reverseFinding(s,language), copy.reverseTip, anticipation, 'virhe'))
      if (s.contact) events.push(courseEvent(s.tick, s.contact === 'cone' ? copy.coneRule : copy.edgeRule,
        stoppingContact(s,language)?.tip ?? copy.contactTip, handling, 'vakava virhe'))
      const boundary=bendFinding(s.cornerRun,language)
      if (boundary) {
        events.push(courseEvent(s.tick,boundary.title,boundary.tip,handling,'virhe'))
      } else if (s.manual?.shift && s.outcome === 'off-route') events.push(courseEvent(s.tick, manualCopy.sequence,
        manualCopy.sequenceTip, handling, 'virhe'))
      else if (s.outcome === 'off-route' && s.variant === 'reverseCorner') {
        const corner = reverseCornerFailure(s,language)
        events.push(courseEvent(s.tick, corner.title, corner.tip, handling, 'virhe'))
      } else if (s.outcome === 'off-route' && !s.turn) events.push(courseEvent(s.tick, copy.gateRule, copy.gateTip, handling, 'virhe'))
      for(const check of s.cabin.technical ?? []) {
        if(!check.answer || check.answer.hold===check.fault) continue
        const part=inspectionPart(check.topic,language), labels=inspectionText[language]
        events.push(courseEvent(check.answer.tick,part.name+' · '+(check.fault?labels.acceptedFault:labels.rejectedSound),
          inspectionReading(check,language)+(check.fault?' '+part.remedy:''),self,check.fault?'vaaratilanne':'virhe'))
      }
      if (s.drill === 'inspection' && (s.outcome === 'finished' || s.outcome==='danger')) {
        const missing = missingInspectionItems(s.cabin, language)
        if (missing) events.push({
          ...courseEvent(s.tick, copy.inspectionRule, copy.inspectionTip(missing), self, 'virhe'),
          practiceId:drills.inspection.id,
        })
      }
      return events
    }
  }
}

type Strengths = Partial<Record<Area, string>>

// These goals also determine which exercises the learner can find for each area.
export function skillGoals(s: Session): Strengths {
  switch (s.world) {
    case 'kamppi': return {[handling]:stationText.fi.finish,[anticipation]:stationText.fi.lightStrength,[others]:freeSignalText.fi.strength}
    case 'city-drive': return cityGoals(s,'fi')
    case 'kallio': return {[handling]:(s.route ? plannedText : kallioText).fi.finish,
      ...(s.route && s.turnSignals && recordedKallioRoute(s).hasTurns && {
        [others]:freeSignalText.fi.strength,...(s.turnObservation && {[anticipation]:freeTurnObservationText.fi.strength})}),
      ...((s.walker || s.pedestrians?.length) && {[others]:kallioYieldText.fi.strength})}
    case 'free-drive': return s.scenarioId===unsignedCycleId ? {[anticipation]:unsignedCycleText.fi.strength} : s.scenarioId===cycleCrossingId ? {[others]:freeCycleStrength.fi} : {}
    case 'night-road': return { ...nightRoad.scenarios[s.variant].goals }
    case 'exam-road': return { ...examVariants[s.variant].goals }
    case 'course': return { ...drills[s.variant].goals }
    case 'street': return { ...junctions[s.junction].goals }
    case 'school': return { ...schoolZone.scenarios[s.variant].goals }
    case 'crossing': return { ...crossings.scenarios[s.crossing].goals }
    case 'rural-tour':
    case 'signposted':
    case 'overtaking':
    case 'motorway':
    case 'rural-entry':
    case 'parking':
    case 'shared-street':
    case 'roadworks':
    case 'railway':
    case 'bus-stop':
    case 'lane-change':
    case 'departure':
    case 'left-turn':
    case 'cycle-turn':
    case 'roundabout':
    case 'narrow-street': return { ...roadScenarios.steeredById.get(s.scenarioId)!.variant.goals }
  }
  return {}
}

function cityGoals(s:Extract<Session,{world:'city-drive'}>,language:LessonLanguage):Strengths {
  const t=cityDriveText[language],{lights,turns}=cityRoute(s.scenarioId)
  const failed=(...rules:string[])=>s.events.some(e=>rules.includes(e.rule))
  return {
    ...(!failed('lane','opposing','reserved') && {[handling]:t.clean}),
    ...(!failed('signal','blocked','nearMiss','yield','carNearMiss','gap') && {[others]:turns.length ? t.others : t.gave}),
    ...(turns.length && !failed('turnObservation') ? {[anticipation]:t.checks} :
      lights.length && !failed('redLight','amberLight') ? {[anticipation]:t.lights} : !failed('speed') && {[anticipation]:t.ahead}),
  }
}

function completedSkills(s: Session, language: LessonLanguage): Strengths {
  if (s.outcome !== 'finished') return {}
  if (s.world==='city-drive') return cityGoals(s,language)
  if (s.world==='kamppi') return {[handling]:stationText[language].finish,
    ...(!s.events.some(e=>e.rule==='redLight' || e.rule==='amberLight') && {[anticipation]:s.change?.phase==='settled' &&
      !s.events.some(e=>e.rule==='change' && (e.fault==='mirror' || e.fault==='shoulder')) ? stationChangeText[language].strength : stationText[language].lightStrength}),
    ...(!s.events.some(e=>e.rule==='signal' || e.rule==='blocked' || (e.rule==='change' && e.fault==='signal')) && {[others]:s.pedestrians?.some(p=>p.walker.yielded)
      ? kallioYieldText[language].strength : freeSignalText[language].strength})}
  if (s.world === 'kallio') {
    const strengths=[]
    if ((s.walker?.yielded || s.pedestrians?.some(p=>p.walker.yielded)) && !s.events.some(e=>e.rule==='yield' || e.rule==='nearMiss'))
      strengths.push(kallioYieldText[language].strength)
    if (s.turnSignals?.correct && !s.events.some(e=>e.rule==='signal')) strengths.push(freeSignalText[language].strength)
    const positioned=s.turnPosition?.correct && !s.events.some(e=>e.rule==='turnPosition')
    const finish=(s.route ? plannedText : kallioText)[language].finish
    return {[handling]:positioned ? finish+'. '+turnPositionText[language].strength : finish,...(strengths.length>0 && {[others]:strengths.join(' ')}),
      ...(s.turnObservation?.correct && !s.events.some(e=>e.rule==='turnObservation') ? {[anticipation]:freeTurnObservationText[language].strength} : {})}
  }
  if (s.world === 'free-drive') {
    const anticipationSkills=[]
    if (s.cyclist?.entry?.observed) anticipationSkills.push(unsignedCycleText[language].strength)
    if (s.stop?.demonstrated) anticipationSkills.push(language==='fi' ? junctions.stop.goals[anticipation] : junctionFeedback[language].stopStrength)
    if (s.turnObservation?.demonstrated) anticipationSkills.push(freeTurnObservationText[language].strength)
    const othersStrength=s.walker?.yielded ? (language==='fi' ? crossings.scenarios.walking.goals[others] :
      residentialStrengths[language][crossings.scenarios.walking.id]?.[others]) : s.turnSignals?.demonstrated ? freeSignalText[language].strength : undefined
    const cycleStrength=s.cyclist?.yielded ? freeCycleStrength[language] : undefined
    return {
      ...(s.distance >= 90 && {[handling]:freeText[language].strength}),
      ...(anticipationSkills.length>0 && {[anticipation]:anticipationSkills.join(' ')}),
      ...((othersStrength || cycleStrength) && {[others]:[othersStrength,cycleStrength].filter(Boolean).join(' ')}),
    }
  }
  const skills = skillGoals(s)
  if (s.world === 'course' && s.drill === 'combined' && s.sawMirror && s.sawShoulder) {
    skills[anticipation] = language === 'fi' ? drills.reverse.goals[anticipation] : handlingStrengths[language].reverse?.[anticipation]
  }
  if (s.world === 'course' && language !== 'fi') {
    if (s.cabin.technical && skills[self]) skills[self] = inspectionText[language].strength
    const translations = handlingStrengths[language][s.variant]
    if (translations) for (const area of areas) if (skills[area]) skills[area] = translations[area] ?? skills[area]
  }
  if (s.world === 'exam-road' && language !== 'fi') {
    const copy = examRoadText[language]
    skills[handling] = copy.handlingStrength
    skills[others] = copy.trafficStrength
    skills[anticipation] = copy.anticipationStrength
  }
  if (s.world === 'night-road' && language !== 'fi') {
    if (s.variant === 'meeting') {
      skills[others] = riskReview[language].nightBeamStrength
      skills[anticipation] = riskReview[language].nightSpotStrength
    } else skills[anticipation] = wildlifeStrengths[language][s.variant]
  }
  if (language !== 'fi' && (s.world === 'school' || s.world === 'crossing' || s.world === 'shared-street' || s.world === 'departure' || s.world === 'narrow-street' || s.world === 'cycle-turn' || s.world === 'left-turn' || s.world === 'roundabout')) {
    const id = s.world === 'school' ? schoolZone.scenarios[s.variant].id : s.world === 'crossing' ? crossings.scenarios[s.crossing].id : s.scenarioId
    const translations = residentialStrengths[language][id]
    if (translations) for (const area of areas) if (skills[area]) skills[area] = translations[area] ?? skills[area]
  }
  if (language !== 'fi' && (s.world === 'street' || s.world === 'left-turn' || s.world === 'lane-change' || s.world === 'bus-stop'
    || s.world === 'parking' || s.world === 'roadworks' || s.world === 'railway')) {
    const id = s.world === 'street' ? junctions[s.junction].id : s.scenarioId
    if (s.world==='lane-change' || s.world==='parking' || s.world==='roadworks' || s.world==='railway' || cityTasks.has(id)) {
      const translations = (s.world==='lane-change' && laneVariantStrengths[language][id])
        || (s.world==='parking' && parkingVariantStrengths[language][id]) || cityStrengths[language][s.world]
      for (const area of areas) if (skills[area]) skills[area] = translations[area] ?? skills[area]
    }
  }
  if (language !== 'fi' && (s.world === 'rural-tour' || s.world === 'rural-entry' || s.world === 'overtaking' || s.world === 'signposted' || s.world === 'motorway')) {
    const translations = ruralStrengths(s.scenarioId,language)
    if (translations) for (const area of areas) if (skills[area]) skills[area] = translations[area] ?? skills[area]
  }
  if (s.world === 'street' && language !== 'fi') {
    const copy = junctionFeedback[language]
    if (skills[others]) {
      skills[others] = s.junction === 'emergency' ? copy.ambulanceStrength : s.junction === 'tramCrossing' ? copy.tramStrength :
        s.junction === 'priority' ? copy.priorityYield : copy.trafficStrength
    }
    if (skills[anticipation] && s.junction === 'winterYield') skills[anticipation] = riskReview[language].bankStrength
    if (skills[anticipation] && (s.junction === 'empty' || s.junction === 'rainYield')) skills[anticipation] = copy.scanStrength
    if (skills[anticipation] && s.junction === 'stop') skills[anticipation] = copy.stopStrength
    if (skills[anticipation] && s.junction === 'priority') skills[anticipation] = copy.priorityStrength
    if (skills[anticipation] && s.junction === 'unsignaledTurn') skills[anticipation] = copy.turnStrength
  }
  if ((s.world === 'street' && junctions[s.junction].control === 'B6' && !s.stoppedAtLine) ||
      (s.world === 'crossing' && crossings.scenarios[s.crossing].stoppedVan && !s.stoppedBeside)) delete skills[anticipation]
  return skills
}

function suggestedPractice(s: Session, area: Area, event: RatedEvent) {
  if (event.practiceId) return event.practiceId
  if (s.world === 'night-road') return nightRoad.scenarios[s.variant].id
  if (s.world === 'school') return schoolZone.scenarios[s.variant].id
  if (s.world === 'exam-road') {
    if (event.practicePack === 'speed') return schoolZone.scenarios.standard.id
    if (event.practicePack === 'yielding') return junctions.stop.id
    if (event.practicePack === 'crossing') return crossings.scenarios.walking.id
    return drills.reverse.id
  }
  if (s.world === 'course' && s.cabin.technical) return drills.technical.id
  if (s.world === 'course' && s.drill === 'combined' && area === anticipation && event.tick === s.uncheckedReverseTick) return drills.reverse.id
  if (s.world === 'course' && s.drill === 'combined' && area === handling && s.contact)
    return s.speed<0 ? drills.reverse.id : drills.stop.id
  if (s.world === 'course' && s.drill !== 'combined') return drills[s.variant].id
  if (s.world === 'crossing') return crossings.scenarios[s.crossing].id
  if (s.world === 'street' && s.junction !== 'right') return junctions[s.junction].id
  if (s.world === 'rural-tour') return s.economy || s.thaw ? s.scenarioId : ruralTour.scenarios.standard.id
  if (s.world === 'shared-street' || s.world === 'roundabout' || s.world === 'roadworks' || s.world === 'railway' || s.world === 'motorway' || s.world === 'lane-change' || s.world === 'bus-stop' || s.world === 'parking' || s.world === 'rural-entry' || s.world === 'overtaking' || s.world === 'signposted') return s.scenarioId
  if (area === handling) return drills.steering.id
  if (area === self) return drills.inspection.id
  if (area === anticipation) return s.world === 'departure' ? s.scenarioId : departure.scenarios.standard.id
  if (s.world === 'cycle-turn' || s.world === 'left-turn') return s.scenarioId
  return scenario.id
}

// A single incident can generate several findings. Keep the first at the worst severity.
export function worstFinding(events: readonly RatedEvent[]) {
  return events.reduce<RatedEvent | undefined>((prior, event) =>
    !prior || severityGrades[event.severity] < severityGrades[prior.severity] ? event : prior, undefined)
}

export function weakestScore<T extends { grade: Grade | null, worst?: RatedEvent }>(scores: readonly T[]) {
  return scores.filter(row => row.worst).sort((a, b) => a.grade! - b.grade!)[0]
}

export function assess(s: Session, language: LessonLanguage = 'fi', retryFromTick = 0) {
  const events = eventsFor(s, language)
  const skills = completedSkills(s, language)
  // A close call anywhere in the drive outweighs praise: no strength lines next to a hazard (B-35).
  const hazard = events.some(event => event.severity === 'vaaratilanne')
  const scores = areas.map(area => {
    const relevant = events.filter(event => event.area === area)
    const worst = worstFinding(relevant)
    if (retryFromTick > 0 && worst && worst.tick <= retryFromTick) {
      // Resolve the new finding's exercise while the full simulation state is available.
      const fresh = worstFinding(relevant.filter(event => event.tick > retryFromTick))
      if (fresh) fresh.practiceId ??= suggestedPractice(s, area, fresh)
    }
    const strength = worst || hazard ? undefined : skills[area]
    const grade: Grade | null = worst ? severityGrades[worst.severity] : strength ? 5 : null
    return { area, grade, strength, worst, practiceId: worst ? suggestedPractice(s, area, worst) : undefined }
  })
  const weakest = weakestScore(scores)
  return { scores, events, weakest, suggestion: weakest?.practiceId }
}

// Saved grades and evidence belong to the original drive. Translate only wording we can identify.
export function translateSavedAssessment(saved: ReturnType<typeof assess>, end: Session, language: LessonLanguage) {
  if (language === 'fi') return saved
  const original = eventsFor(end), localized = eventsFor(end, language)
  const previousGlareTip=nightRules[language].glare.tip
  const originalSkills = completedSkills(end, 'fi'), localizedSkills = completedSkills(end, language)
  // Older reports grouped even a single missing mirror under “peilit”.
  const fi = assessmentText.fi
  const reversing = end.world === 'exam-road' ? end.parking : end.world === 'course' ? end : null
  const reverseTick = reversing?.uncheckedReverseTick == null ? null :
    end.tick - reversing.tick + reversing.uncheckedReverseTick
  const oldTip = end.world === 'course' && end.drill === 'inspection'
    ? fi.inspectionTip(missingChecks(end.cabin).map(item => fi.checks[item]).join(', ')) : undefined
  function translateEvent(event: RatedEvent) {
    let archivedTip:string|undefined
    const oldExit=reversing?.exit && previousExitRule(reversing.exit,event.tick-end.tick+reversing.tick,event)
    const index = original.findIndex((row,i) => {
      if (row.tick !== event.tick || row.area !== event.area || row.severity !== event.severity) return false
      if (oldExit && row.title===exitConfig.rules[oldExit].title) {
        archivedTip=examRoadText[language].exitRules[oldExit].tip
        return true
      }
      // Reconstructing an older replay can produce measurements absent from the saved report.
      if (end.world==='free-drive' && row.title===event.title) {
        const fault=end.events[i].rule
        if (fault==='lane' && event.section===row.section && event.tip===freePositionTips.fi.lane) {
          archivedTip=freePositionTips[language].lane
          return true
        }
        if (fault==='cycleYield' || fault==='cycleContact') {
          const key=fault==='cycleYield' ? 'yield' : 'contact'
          const unsigned=end.scenarioId===unsignedCycleId
          if (event.section===(unsigned ? '4 §' : 'liite 3.2, B7') &&
            event.tip===(unsigned ? unsignedCycleText.fi.tip : cycleTurn.rules[key].tip)) {
            archivedTip=unsigned ? unsignedCycleText[language].tip : residentialRule('turn',key,cycleTurn.rules[key],language).tip
            return true
          }
        }
      }
      if ((end.world==='school' || end.world==='exam-road') && row.title===event.title) {
        const key=end.events[i]?.rule
        if (key==='children' || key==='limit') {
          const target=end.world==='school' ? schoolZone.triggers.cautionSpeed : examFile.triggers.cautionSpeed
          const section=key==='limit' ? 'Liite 3.3, C32' : schoolZone.rules.children.section
          if (event.section===section && event.tip===schoolRule(key,'fi',undefined,target).tip) {
            archivedTip=schoolRule(key,language,undefined,target).tip
            return true
          }
        }
      }
      if (end.world==='night-road' && end.events[i].rule==='glare' && event.section==='49 §' &&
        event.title==='Kaukovalot häikäisivät vastaantulijaa' && event.tip===nightRoad.rules.glare.tip) {
        archivedTip=previousGlareTip
        return true
      }
      if (end.world==='roundabout' || end.world==='narrow-street') {
        const previous=previousResidentialFeedback[end.world+'.'+end.events[i].rule]
        if (previous && previous.section===event.section && (previous.title ?? row.title)===event.title &&
          (previous.tip ?? row.tip)===event.tip) return true
      }
      if (end.world==='parking') {
        const previous=previousParkingFeedback[end.events[i].rule]
        if (previous && previous.title===event.title && previous.section===event.section && previous.tip===event.tip) return true
      }
      if (end.world==='kamppi' && row.title===event.title) {
        const finding=end.events[i]
        if (finding.rule==='contact' && event.section==='Harjoitusradan tavoite' && event.tip===queueText.fi.tip) return true
        if (finding.rule==='gap' && event.section===row.section &&
          event.tip===queueDistance(finding,'fi')+'. '+motorway.rules.gap.tip) {
          archivedTip=queueDistance(finding,language)+'. '+ruralRule('motorway','gap',motorway.rules.gap,language).tip
          return true
        }
        if (finding.rule==='change' && row.section===event.section && event.tip===laneChange.rules[finding.fault].tip) {
          archivedTip=cityRule('lane-change',finding.fault,laneChange.rules[finding.fault],language).tip
          return true
        }
      }
      if (row.title===event.title && (end.world==='rural-entry' || end.world==='overtaking' || end.world==='rural-tour' ||
        end.world==='motorway' || end.world==='signposted' || end.world==='railway' || end.world==='roadworks' ||
        end.world==='departure' || end.world==='bus-stop' || end.world==='lane-change' || end.world==='kamppi')) {
        // A departure can also end with an extra route finding after the recorded events.
        const finding=end.events[i]
        const key=end.world==='kamppi' && finding?.rule==='change' ? 'lane-change.'+finding.fault :
          end.world+'.'+finding?.rule
        const previous=previousRuralFeedback[key] ?? previousCityFeedback[key]
        if (previous && previous.section===event.section && (previous.tip ?? row.tip)===event.tip) return true
      }
      if (row.section !== event.section) return false
      if (end.world==='course' && end.cornerRun?.edge && row.tick===end.tick &&
        event.title===riskReview.fi.cornerEdge[end.cornerRun.edge] && event.tip===riskReview.fi.cornerAdvice) return true
      if (end.world==='street' && end.junction==='winterYield' && row.title===event.title) {
        const key=end.events[i].rule
        if ((key==='scan' || key==='snowbank') && event.tip===reviewedJunction(key).tip) {
          archivedTip=reviewedJunction(key,undefined,undefined,language).tip
          return true
        }
      }
      if (end.world==='course' && end.contact && row.tick===end.tick && row.title===event.title &&
          event.tip===fi.contactTip && stoppingContact(end,'fi')) {
        archivedTip=assessmentText[language].contactTip
        return true
      }
      if (end.world==='course' && (end.drill==='steering' || end.drill==='avoidance') && row.tick===end.tick) {
        if (end.drill==='avoidance' && end.contact==='edge' && event.title===fi.edgeRule && event.tip===fi.contactTip) return true
        if (end.contact==='cone' && event.title===fi.coneRule && event.tip===fi.contactTip) return true
        if (end.outcome==='off-route' && event.title===fi.gateRule && event.tip===fi.gateTip) return true
      }
      // Earlier reports used a generic tip, with either a generic or a specific title.
      if (reversing && row.tick === reverseTick && row.title === reverseFinding(reversing,'fi') &&
        (event.title === fi.reverseRule || event.title === row.title) && event.tip === fi.reverseTip) return true
      return row.title === event.title && (row.tip === event.tip || (row.title === fi.inspectionRule && event.tip === oldTip))
    })
    const match = localized[index]
    return match ? { ...event, title: match.title, tip: archivedTip ?? match.tip } : event
  }
  function translateScore(row: typeof saved.scores[number]) {
    const strength = row.strength && row.strength === originalSkills[row.area] ? localizedSkills[row.area] ?? row.strength : row.strength
    return { ...row, strength, worst: row.worst && translateEvent(row.worst) }
  }
  return { ...saved, scores: saved.scores.map(translateScore), events: saved.events.map(translateEvent),
    weakest: saved.weakest && translateScore(saved.weakest) }
}

export function examFailure(grades: readonly (Grade | null)[], danger: boolean, interruptedByExaminer: boolean, language: LessonLanguage = 'fi') {
  const copy = assessmentText[language]
  if (interruptedByExaminer) return copy.interruption
  if (danger) return copy.danger
  const failure = failingExamGrade(grades)
  return failure ? copy[failure] : null
}
