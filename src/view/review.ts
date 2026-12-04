import { distractionCue } from '../sim/distraction'
import { assistActivity } from '../sim/driver-assists'
import { showAssistComparison } from './assist-comparison'
import { viewObscured } from '../sim/condensation'
import {exitConfig,parkingBrakeApplied} from '../sim/vehicle-exit'
import { inspectionSource,technicalChecks } from '../content/technical-checks'
import { inspectionReading } from '../sim/technical-inspection'
import { lightLabels } from '../sim/traffic-lights'
import { HZ, junctions, lightsAt, yieldRight } from '../sim/intersection'
import { junctionWinter } from '../content/winter-junction'
import { assess } from '../learning/assessment'
import { showAssessment } from './assessment'
import { assessmentText } from '../content/assessment-translations'
import { junctionFeedback } from '../content/junction-feedback'
import { sectionLabel, trafficAct, trafficActEditions } from '../content/law-reviews'
import { guidedTaskText } from '../content/guided-task-translations'
import { lessonOverview, type LessonLanguage } from '../content/lesson-translations'
import { lessons } from '../learning/lessons'
import { ruleDetail } from './rule-detail'
import { reconstruct, type Recording, type Session } from '../sim/replay'
import { gazeLabels, observationLog } from '../sim/observation'
import { departure } from '../sim/departure'
import { detour, signposted } from '../sim/signposted'
import { overtaking } from '../sim/overtaking'
import { motorway } from '../content/motorway-road'
import { thawRoad, thawWheelNames } from '../sim/gravel-thaw'
import { ruralTour } from '../sim/rural-tour'
import { ruralEntry } from '../sim/rural-entry'
import { discClockTime, roundedDiscMinute, parking, parkingCrosswalkPosition, parkingJunctionPosition, parkingSignAt } from '../sim/parking'
import { signNames } from '../content/traffic-signs'
import { sharedStreet } from '../sim/shared-street'
import { roadworks, workLimit } from '../sim/roadworks'
import { railway, trainPhase } from '../sim/railway'
import { busStop } from '../sim/bus-stop'
import { busLaneStage, laneChange } from '../sim/lane-change'
import { seasonalPatches, axlesOnPatch } from '../content/seasonal-crossing'
import { crossings } from '../sim/crossing'
import { animalNames, nightRoad } from '../sim/night-road'
import { ambulanceCleared } from '../sim/emergency-vehicle'
import { tramCleared } from '../sim/tram'
import { cycleTurn } from '../sim/cycle-turn'
import { leftTurn } from '../sim/left-turn'
import { turnLightCaption } from './exercises'
import { roundabout, roundaboutRoute } from '../sim/roundabout-road'
import { narrowRoad, parkingRoads, signedRoadFor } from '../content/road-scenarios'
import { narrowStreet } from '../sim/narrow-street'
import { drills, missingChecks } from '../sim/practice'
import { showStoppingComparison } from './stopping-comparison'
import { stoppingDistanceSource } from '../content/braking-surfaces'

import { schoolZone } from '../sim/school-zone'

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

function junctionSource(reference: string, language: LessonLanguage) {
  const act = trafficActEditions[language]
  source.href = act.url
  source.hreflang = act.language
  const prefix = trafficAct.title + ', '
  source.textContent = reference.startsWith(prefix) ? act.title + ', ' + sectionLabel(reference.slice(prefix.length), language) : reference
}

export function feedback(final: Session, seek?: (tick: number) => void, savedReport?: ReturnType<typeof assess>, recording?:Recording, retry?:RetryEvent, language: LessonLanguage = 'fi') {
  const report = savedReport ?? assess(final, language)
  const copy = assessmentText[language]
  el('feedback').lang = language
  const list = el('rule-events')
  list.replaceChildren()
  list.hidden = true
  source.removeAttribute('hreflang')
  source.hidden = final.world === 'course'
  showAssessment(report, !!seek, language)
  const brakingSpeed = final.world === 'course' && final.outcome === 'finished' && final.braking ? final.braking.startSpeed * 3.6 : undefined
  showStoppingComparison(brakingSpeed)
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
  if (final.world === 'night-road') {
    if (final.animal) {
      const name = animalNames[final.animal.species]
      el('feedback-title').textContent = final.outcome === 'collision' ? 'Osuma eläimeen' : final.outcome === 'timeout' ? 'Maantieosuus jäi kesken' :
        final.events.length ? 'Eläinhavainto jäi ilmoittamatta' : 'Turvallinen eläinkohtaaminen'
      el('feedback-body').textContent = final.spottedTick === null ? 'Ajosta puuttuu eläinhavainto.' : name+' havaittu ajassa '+seconds(final.spottedTick)+'.'
      el('feedback-tip').textContent = 'Vertaa uusinnassa havaintoasi, jarrutustasi ja eläimen liikettä.'
      source.href = nightRoad.url
      source.textContent = 'Tieliikennelaki 729/2018, 5 §'
      return
    }
    el('feedback-title').textContent = final.outcome === 'timeout' ? 'Maantieosuus jäi kesken' :
      final.events.length ? 'Pimeän ajon palaute' : 'Turvallinen kohtaaminen pimeässä'
    el('feedback-body').textContent = final.spottedTick === null ? 'Jalankulkijan havaintoa ei kirjattu.' :
      'Havaitsit jalankulkijan ajassa ' + seconds(final.spottedTick) + '.'
    el('feedback-tip').textContent = 'Uusinnan havaintovalikosta voit siirtyä valojen vaihtoon ja kirjattuun havaintoon.'
    source.href = nightRoad.url
    source.textContent = nightRoad.source
    return
  }
  const parked=final.world==='course'?final:final.world==='exam-road'?final.parking:null
  if(parked?.exit){
    const exit=parked.exit
    el('feedback-title').textContent=exit.leftAt!==null?'Poistuit autosta':final.outcome==='danger'?'Ovi esti pyöräilijän kulun':'Poistuminen jäi kesken'
    el('feedback-body').textContent=exit.events.length?exit.events.map(e=>exitConfig.rules[e.rule].title+'. '+exitConfig.rules[e.rule].tip).join(' '):
      exit.leftAt!==null?drills.exit.summary:'Tarkasta auton tila ja sivulla kulkeva liikenne.'
    el('feedback-tip').textContent=final.world==='exam-road'?'Ajomatka '+(final.distance/1000).toLocaleString('fi',{maximumFractionDigits:2})+' km.':''
    source.textContent=exitConfig.source;source.href=exitConfig.url;source.hidden=false
    return
  }
  if (final.world === 'exam-road') {
    el('feedback-title').textContent = final.outcome === 'finished' ? 'Saavuit varikolle' : 'Koereitti keskeytyi'
    el('feedback-body').textContent = 'Ajomatka ' + (final.distance / 1000).toLocaleString('fi', { maximumFractionDigits: 2 }) + ' km.'
    el('feedback-tip').textContent = final.outcome === 'danger' ? 'Jalankulkijan läheltä sivuuttaminen keskeytti koeajon.' :
      final.outcome === 'off-route' ? 'Pysäytä auto varikon keltaiseen ruutuun.' : ''
    source.textContent = 'Tieliikennelaki 729/2018'
    source.href = schoolZone.url
    return
  }
  if (final.world === 'street' && (final.junction !== 'right' || final.events[0]?.rule === 'nearMiss' && final.outcome !== 'collision')) {
    const clean = final.outcome === 'finished' && !final.events.length
    const empty = junctions[final.junction].checkBothSides && !final.traffic.length
    const junction = junctionFeedback[language]
    el('feedback-title').textContent = clean ? junction.success : junction.heading
    el('feedback-body').textContent = clean ? (empty ? junction.empty : final.stoppedAtLine ? junction.stopped : junction.gap)
      : final.outcome === 'timeout' ? junction.timeout : junction.review
    const emergency = final.traffic.some(a => a.ambulance)
    if (emergency) {
      if (clean) el('feedback-body').textContent = 'Ylitit risteyksen häiritsemättä ambulanssin kulkua.'
      el('feedback-tip').textContent = 'Anna hälytysääntä ja sinivaloja käyttävälle ajoneuvolle esteetön kulku myös sen lähestyessä vasemmalta.'
    }
    if (final.tram) {
      if (clean) el('feedback-body').textContent = 'Ylitit kiskot turvallisesti. Raitiovaunu pääsi jatkamaan esteettä Lehmustien pysäkille.'
      el('feedback-tip').textContent = 'Tässä valo-ohjaamattomassa risteyksessä myös vasemmalta tulevalle raitiovaunulle annetaan esteetön kulku.'
    }
    if (final.turner) {
      if (clean) el('feedback-body').textContent = 'Ylitit risteyksen turvallisesti. Vastaantulija kääntyi Lehmustielle ilman vilkkua.'
      el('feedback-tip').textContent = 'Vasemmalle kääntyvän kuljettajan tulee näyttää suuntamerkki ja väistää vastaantulevaa liikennettä. Seuraa silti auton ajolinjaa ja varaudu jarruttamaan.'
    }
    if (clean && junctions[final.junction].control === 'signals') {
      el('feedback-body').textContent = 'Noudatit oman ajosuuntasi liikennevaloa ja ylitit risteyksen turvallisesti.'
    }
    if (clean && junctionWinter(final.junction)) {
      el('feedback-body').textContent = 'Tarkistit vasemman sivukadun lumivallin ohi ja ylitit risteyksen häiritsemättä risteävää liikennettä.'
    }
    if (clean && junctions[final.junction].control === 'priority-road') {
      el('feedback-title').textContent = 'Kaksi risteystä ylitetty turvallisesti'
      el('feedback-body').textContent = 'Ajoit Lehmustien yli etuajo-oikeutettua tietä ja ylitit Pajukadun häiritsemättä oikealta tulevaa liikennettä.'
    }
    if (!final.turner && !final.tram && !emergency) el('feedback-tip').textContent = ''
    junctionSource(junctions[final.junction].source, language)
    return
  }
  if (final.world === 'school') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen koulun ohitus' : 'Koulukadun palaute'
    el('feedback-body').textContent = clean ? 'Noudatit nopeusrajoituksia ja ohitit lapset rauhallisella nopeudella.'
      : final.outcome === 'timeout' ? 'Ajo koulun ohi jäi kesken.' : 'Vertaa uusinnassa ajonopeuttasi tien merkkeihin ja lasten sijaintiin.'
    el('feedback-tip').textContent = ''
    source.href = schoolZone.url
    source.textContent = schoolZone.source
    return
  }
  if (final.world === 'narrow-street') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen kohtaaminen' : 'Kapean kadun palaute'
    el('feedback-body').textContent = clean ? 'Annoit vastaantulevalle tilaa, säilytit sivuvaran ja palasit omalle puolellesi.'
      : final.outcome === 'timeout' ? 'Pysäköityjen autojen sivuuttaminen jäi kesken.' : 'Tarkastele tapahtumahetkellä autojen etäisyyksiä ja ajolinjaasi.'
    el('feedback-tip').textContent = ''
    const meeting = narrowRoad.meetings.get(final.scenarioId)
    if (meeting && clean) el('feedback-body').textContent = meeting.player.code === 'B3'
      ? 'Arvioit kohtaamistilan B3-merkin kohdalla ja palasit turvallisesti omalle puolellesi.'
      : 'Noudatit B4-merkin väistämisvelvollisuutta ja palasit turvallisesti omalle puolellesi.'
    source.href = narrowStreet.url
    source.textContent = narrowStreet.source + (meeting ? ' sekä merkit B3 ja B4' : '')
    return
  }
  if (final.world === 'roundabout') {
    const clean = final.outcome === 'finished' && !final.events.length
    const {exitNumber,target} = roundaboutRoute(final.scenarioId)
    const exit = ['ensimmäisestä','toisesta','kolmannesta'][exitNumber-1]
    el('feedback-title').textContent = clean ? 'Turvallinen ajo kiertoliittymässä' : 'Kiertoliittymän palaute'
    el('feedback-body').textContent = clean ? `Liityit sopivaan väliin, näytit oikeaa vilkkua ja poistuit ${exit} liittymästä (${target.outgoing.street.name}).`
      : final.outcome === 'timeout' ? 'Kiertoliittymäharjoitus jäi kesken.' : 'Tarkastele ajolinjaa, liittymisväliä ja vilkun ajoitusta uusinnassa.'
    if(final.dual) {
      el('feedback-body').textContent=clean ? 'Vaihdoit sisäkaistalta ulkokaistalle turvalliseen väliin ja poistuit Puistotielle.' :
        'Tarkista uusinnasta oma kaistanvaihtosi ja ulkokaistalla ajaneen auton sijainti.'
    }
    el('feedback-tip').textContent = ''
    source.href = roundabout.url
    source.textContent = final.dual ? 'Tieliikennelaki 729/2018, 35 ja 48 §' : roundabout.source
    return
  }
  if (final.world === 'left-turn') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen vasen käännös' : 'Vasemman käännöksen palaute'
    el('feedback-body').textContent = clean ? 'Valitsit sopivan välin. Vastaantulevat autot jatkoivat häiriöttä ja päädyit Lehmustien oikealle kaistalle.'
      : final.outcome === 'timeout' ? 'Käännös jäi kesken.' : 'Tarkastele kääntymishetkeä ja vastaantulevien etäisyyttä uusinnassa.'
    el('feedback-tip').textContent = ''
    source.href = leftTurn.url
    if (final.signalOffsetSeconds !== undefined) {
      if (clean) el('feedback-body').textContent = 'Noudatit vasemman käännöksen nuolivaloa, tarkistit katveen ja ajoit Lehmustien oikealle kaistalle.'
      source.textContent = leftTurn.source + ' · ' + leftTurn.signalSource
    } else source.textContent = leftTurn.source
    return
  }
  if (final.world === 'cycle-turn') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen oikea käännös' : 'Oikean käännöksen palaute'
    const rider = final.riderKind === 'scooter' ? 'sähköpotkulautailijaa' : 'pyöräilijää'
    el('feedback-body').textContent = clean ? 'Tarkistit oikean puolen, näytit vilkkua ja käännyit oikealle häiritsemättä ' + rider + '.'
      : final.outcome === 'timeout' ? 'Käännös jäi kesken.' : 'Tarkastele ajolinjaasi ja ' + rider + ' tapahtumahetkellä.'
    el('feedback-tip').textContent = ''
    source.href = cycleTurn.url
    source.textContent = final.riderKind === 'scooter' ? 'Tieliikennelaki 729/2018, 24 ja 52 §' : cycleTurn.source
    return
  }
  if (final.world === 'crossing') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen suojatien ohitus' : 'Suojatien palaute'
    el('feedback-body').textContent = clean ? (final.stoppedBeside
      ? 'Pysähdyit pakettiauton rinnalla ja annoit jalankulkijan ylittää ajolinjasi rauhassa.'
      : 'Jalankulkija pääsi ylittämään ajolinjasi esteettä.')
      : final.outcome === 'timeout' ? 'Suojatien ohitus jäi kesken.' : 'Tarkista uusinnasta, missä auto ja jalankulkija olivat tapahtumahetkellä.'
    el('feedback-tip').textContent = final.runStartedAt != null
      ? 'Vertaa uusinnan havaintovalikosta lapsen juoksun alkua oman jarrutuksesi ajoitukseen.' : ''
    if (final.season) el('feedback-tip').textContent = 'Vertaa uusinnassa jarrutuksen alkua siihen, milloin renkaat saavuttivat liukkaan kohdan.'
    source.href = crossings.url
    source.textContent = final.glass ? 'Tieliikennelaki 729/2018, 5 ja 27 §'
      : final.runStartedAt !== undefined ? 'Tieliikennelaki 729/2018, 27 ja 29 §' : crossings.source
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
    el('feedback-title').textContent=final.outcome==='finished' ? 'Saavuit Järvitielle' : 'Maantieajo keskeytyi'
    el('feedback-body').textContent='Ajettu maantieosuus '+(final.distance/1000).toLocaleString('fi',{maximumFractionDigits:1})+' km.'
    el('feedback-tip').textContent=''
    source.hidden=true
    return
  }
  if (final.world === 'signposted') {
    const road=signedRoadFor(final), file=final.detour ? detour : signposted
    el('feedback-title').textContent = final.outcome==='finished'
      ? (final.detour ? 'Palasit kiertotieltä Järvitielle' : 'Saavuit määränpäähän')
      : (final.detour ? 'Kiertotien reittipalaute' : 'Järvitien reittipalaute')
    const body=el('feedback-body')
    body.textContent = 'Määränpää: '+final.destination+'.'
    for (const d of final.decisions) {
      const choice=road.boards[d.board].choices.find(c=>c.lane.to.id===d.to)!
      const label=(d.board+1)+'. liittymä: '+choice.destinations.join(' / ')+' '+choice.direction
      body.append(' ')
      if (seek) {
        const button=document.createElement('button')
        button.className='secondary'
        button.textContent=label
        button.addEventListener('click',()=>seek(d.tick))
        body.append(button)
      } else body.append(label+'.')
    }
    el('feedback-tip').textContent = final.outcome==='timeout' ? 'Aika päättyi ennen määränpäätä.' : ''
    source.textContent=file.source
    source.href=file.url
    return
  }
  if (final.world === 'overtaking') {
    const clean = final.outcome==='finished' && !final.events.length
    el('feedback-title').textContent = clean ? (final.solid ? 'Turvallinen kohtaaminen' : 'Turvallinen ohitus') : 'Peltotien palaute'
    el('feedback-body').textContent = clean ? (final.solid ? 'Säilytit turvavälin ja kohtasit vastaantulijat omalla kaistalla.'
      : 'Valitsit turvallisen välin, ohitit vasemmalta ja palasit omalle kaistalle.')
      : !final.solid && !final.events.length && !final.passed ? 'Ohitus jäi tekemättä. Turvallinen päätös voi olla jäädä perään. Voit harjoitella ohitusta uudessa ajossa.'
      : final.outcome==='timeout' ? 'Maantieosuus jäi kesken.' : 'Tarkista ajolinja ja liikenteen sijainti tapahtumahetkellä.'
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
      source.textContent = 'Tieliikennelaki 729/2018, '+(fatigue ? '17 ja 48 §' : d.kind==='phone' ? '98 §' : '3 §')
    } else source.textContent = overtaking.source
    source.href = overtaking.url
    return
  }
  if (final.world === 'motorway') {
    const first = final.events[0]
    el('feedback-title').textContent = first ? motorway.rules[first.rule].title : final.outcome==='finished' ? 'Turvallisesti Koivulan rampille' : 'Moottoritieajo jäi kesken'
    el('feedback-body').textContent = first ? motorway.rules[first.rule].tip : final.outcome==='finished' ? 'Liityit muun liikenteen väliin ja hidastit poistumisrampille.' : 'Tarkastele liittymistä ja poistumista uusinnassa.'
    el('feedback-tip').textContent = ''
    source.textContent = motorway.source
    source.href = motorway.url
    return
  }
  if (final.world === 'rural-entry') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen liittyminen maantielle' : 'Maantieliittymän palaute'
    el('feedback-body').textContent = clean ? 'Tarkistit molemmat suunnat, liityit sopivaan väliin ja jatkoit omalla kaistalla.'
      : final.outcome === 'timeout' ? 'Maantieosuus jäi kesken.' : 'Tarkista ajolinjasi, havaintosi ja maantien liikenne tapahtumahetkellä.'
    el('feedback-tip').textContent = ''
    source.textContent = ruralEntry.source
    source.href = ruralEntry.url
    return
  }
  if (final.world === 'parking') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Pysäköinti onnistui' : 'Pysäköinnin palaute'
    el('feedback-body').textContent = clean ? 'Pysäytit koko auton tavoiteruutuun, suoristit sen ja valitsit P-asennon.'
      : final.outcome === 'timeout' ? 'Pysäköinti jäi kesken ajan päättyessä.' : 'Katso uusinnasta ajolinja ja auton sijainti tapahtumahetkellä.'
    el('feedback-tip').textContent = ''
    source.textContent = parking.source
    source.href = parking.url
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
    el('feedback-title').textContent=clean ? variant.name+' · turvallinen ajo' : variant.name+' · ajopalaute'
    el('feedback-body').textContent=clean ? variant.goals['Muiden huomioiminen'] : 'Vertaa uusinnassa nopeuttasi, kadun merkkejä ja tilaa toisen liikkujan ympärillä.'
    el('feedback-tip').textContent=variant.brief
    source.href=sharedStreet.url
    source.textContent=sharedStreet.source+', '+({E24:'43',E26:'44',E28:'45'}[final.sign])+' §'
    return
  }
  if (final.world === 'roadworks') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Työmaa ohitettu ajoluvalla' : 'Siltatien työmaan palaute'
    el('feedback-body').textContent = clean ? 'Noudatit ohjaajan merkkiä ja ajoit tilapäistä reittiä nopeusrajoituksen mukaan.' : 'Tarkista uusinnasta oma nopeutesi, pysäytysmerkin suunta sekä auton paikka työalueen kohdalla.'
    el('feedback-tip').textContent = 'Vastaantulijan poistuminen ei vielä ole ajolupa. Seuraa liikenteenohjaajan merkkiä.'
    source.textContent = roadworks.source
    source.href = roadworks.url
    return
  }
  if (final.world === 'railway') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen radan ylitys' : 'Tasoristeyksen palaute'
    el('feedback-body').textContent = clean ? 'Tarkistit radan molempiin suuntiin ja ylitit vapaan radan.' : 'Vertaa uusinnassa havaintojasi ja junan sijaintia hetkeen, jolloin saavuit ylityskohtaan.'
    el('feedback-tip').textContent = 'Sovita nopeus niin, että voit pysähtyä ennen rataa. Varmista myös, että radan takana on tilaa koko autolle.'
    source.textContent = railway.source
    source.href = railway.url
    return
  }
  if (final.world === 'bus-stop') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallisesti pysäkin ohi' : 'Bussipysäkin palaute'
    el('feedback-body').textContent = clean ? 'Sovitit nopeutesi bussin liikkeeseen ja jätit sille tilaa.'
      : 'Tarkastele bussin suuntamerkkiä ja autojen väliä uusinnassa.'
    el('feedback-tip').textContent = ''
    source.textContent = busStop.source
    source.href = busStop.url
    return
  }
  if (final.world === 'lane-change') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen kaistanvaihto' : 'Kaistanvaihdon palaute'
    el('feedback-body').textContent = clean ? 'Tarkistit peilin ja katveen, näytit vilkkua ja vaihdoit kaistaa turvalliseen väliin.'
      : 'Tarkista uusinnasta autojen väli, suuntamerkki sekä peili- ja katvehavainnot siirtymisen alussa.'
    el('feedback-tip').textContent = ''
    source.textContent = laneChange.source
    if (final.rearAmbulance) {
      el('feedback-title').textContent = clean ? 'Annoit ambulanssille tilaa' : 'Hälytysajoneuvon väistämisen palaute'
      el('feedback-tip').textContent = 'Tarkista uusinnasta, missä oikean kaistan auto oli kaistanvaihdon alussa ja milloin koko ambulanssi oli ohittanut sinut.'
      source.textContent = 'Tieliikennelaki 10, 35 ja 48 §'
    }
    if (final.zipper) {
      el('feedback-title').textContent = clean ? 'Liityit vuorollasi' : 'Vetoketjun palaute'
      el('feedback-tip').textContent = 'E30-merkin kohdalla jonot yhdistyvät vuorotellen. Katso uusinnasta, kuinka paljon tilaa jäi eteen ja taakse.'
      source.textContent = 'Tieliikennelaki 20, 35 ja 48 § sekä liite 3.5, E30'
    }
    if (final.busLane) {
      el('feedback-title').textContent = clean ? 'Linja-autokaista huomioitu' : 'Asemakadun linja-autokaistan palaute'
      el('feedback-tip').textContent = 'E9.1 aloittaa oikean kaistan varauksen ja E10.1 päättää sen. Suoraan ajavan henkilöauton paikka on tällä osuudella vasemmalla.'
      source.textContent = 'Tieliikennelaki 20, 35 ja 48 § sekä liite 3.5, E9 ja E10'
    }
    source.href = laneChange.url
    return
  }
  if (final.world === 'departure') {
    const clean = final.outcome === 'finished' && !final.events.length
    el('feedback-title').textContent = clean ? 'Turvallinen liikkeellelähtö' : 'Liikkeellelähdön palaute'
    el('feedback-body').textContent = clean ? 'Tarkistit peilin ja katveen, näytit vasenta vilkkua ja jätit takaa tulevalle tilaa.'
      : final.exit === 'kerb' ? 'Auto osui reunakiveen.' : final.exit === 'wrong-lane' ? 'Siirryit vastaantulevien kaistalle.'
      : final.outcome === 'timeout' ? 'Harjoituksen ajoaika päättyi.' : 'Tarkastele lähdön tapahtumia uusinnassa.'
    el('feedback-tip').textContent = final.exit ? 'Ohjaa loivasti ajokaistan keskelle ja suorista auto.' : ''
    source.href = departure.url
    source.textContent = departure.source
    return
  }
  if (final.world === 'course') {
    if (final.drill !== 'combined') {
      const success = final.outcome === 'finished' && final.eventTick === null
      el('feedback-title').textContent = success ? copy.success : copy.again
      const body = el('feedback-body')
      const task = drills[final.variant]
      const lesson = language !== 'fi' && 'lesson' in task ? lessons.find(row => row.number === task.lesson.number) : undefined
      body.textContent = success ? (lesson ? lessonOverview(lesson, language).summary : task.summary) : final.outcome === 'timeout' ? copy.timeout :
        final.contact === 'cone' ? copy.cone : final.contact === 'edge' ? copy.edge :
        final.drill === 'inspection' ? copy.missing + ' · ' + missingChecks(final.cabin).map(item => copy.checks[item]).join(', ') :
        final.manual?.shift ? 'Kytketyt vaiheet ' + final.manual.shift.engagedAt.length + '/4. Tarkista vaihteet ja nopeus uusinnasta.' :
        final.manual?.hill ? 'Varmistit auton tavoiteruudussa. Tarkastele mäkilähdön tapahtumia uusinnassa.' :
        final.manual ? 'Pysähdyit tavoiteruutuun. Moottorin sammumisia ajon aikana: ' + final.manual.stalls.length + '.' :
        final.cornerRun ? 'Tarkista ajolinja ja kaarteen tulonopeus uusinnasta.' :
        final.drill === 'steering' || final.drill === 'avoidance' ? copy.gates : copy.reverse
      el('feedback-tip').textContent = success ? '' : guidedTaskText(task, language).brief
      if (final.manual?.hill) el('feedback-tip').textContent = 'Suurin vierintä alamäkeen ' +
        final.manual.hill.maxRollback.toLocaleString('fi', { maximumFractionDigits: 2 }) + ' m. Moottorin sammumisia ' + final.manual.stalls.length + '.'
      if(final.cabin.technical) {
        const notes=final.cabin.technical.map(check=>{
          const part=technicalChecks[check.topic]
          if(!check.answer) return part.name+' · tarkastus jäi kesken.'
          const observed=inspectionReading(check)
          return part.name+' · '+observed+' '+(check.fault?part.remedy:'Kohde on kunnossa.')
        })
        const missing=missingChecks(final.cabin)
        body.textContent=[...notes,...(missing.length?['Ohjaamosta jäi tarkistamatta '+missing.join(', ')+'.']:[])].join(' ')
        el('feedback-tip').textContent=''
        source.textContent='Traficom · Ajokoeohje 7.1'
        source.href=inspectionSource
        source.hidden=false
      }
      if (final.cornerRun?.entry) el('feedback-tip').textContent = 'Nopeus kaarteen alussa ' +
        final.cornerRun.entry.speedKmh.toLocaleString('fi', {maximumFractionDigits:1}) + ' km/h.'
      if (final.cornerRun?.ruts?.firstChange != null) el('feedback-tip').textContent +=
        ' Urakosketus muuttui ensimmäisen kerran ajassa ' + seconds(final.cornerRun.ruts.firstChange) + '.'
      if (final.drill === 'avoidance') {
        const first = final.avoidanceStart
        el('feedback-tip').textContent = first
          ? `Ensimmäinen ohjausliike alkoi nopeudessa ${Math.round(first.speedKmh)} km/h. Etupuskurista kartioriviin oli ${first.distance.toLocaleString('fi', {maximumFractionDigits: 1})} m.`
          : 'Et tehnyt ohjausliikettä auton liikkuessa.'
      }
      if (final.assists) {
        source.hidden = false
        source.textContent = 'Bosch · ABS ja ajonvakautus'
        source.href = 'https://www.bosch-mobility.com/en/mobility-topics/esp-paving-the-way-for-road-safety/'
      }
      const run = final.braking
      if (run && success) {
        const decimal = (n: number) => n.toLocaleString('fi', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
        const speed = decimal(run.startSpeed * 3.6)
        body.textContent = `${drills[final.variant].summary} Ennen jarrua ${decimal(run.beforeBrake)} m. Jarrutusmatka nopeudesta ${speed} km/h oli ${decimal(run.afterBrake)} m.`
        el('feedback-tip').textContent = 'Pelissä jarruvoima kasvaa poljinta painettaessa.'
        source.textContent = stoppingDistanceSource.title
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
  const incident = final.outcome === 'collision' ? final.events.find(e => e.rule === 'collision') : final.events[0]
  const conflict = incident !== undefined
  const completed = final.outcome === 'finished'
  const junction = junctionFeedback[language]
  el('feedback-title').textContent = conflict ? junction.rightTitle : completed ? junction.rightSuccess : junction.incomplete
  el('feedback-body').textContent = conflict
    ? `${seconds(incident.tick, language)} · ${final.outcome === 'collision' ? junction.collision : junction.rightExplanation}`
    : completed ? junction.rightClear : junction.waitRight
  el('feedback-tip').textContent = conflict ? junction.rightGuidance : ''
  junctionSource(yieldRight.source, language)
}

export function createReview(redraw: () => void, activateAudio: () => void, horn: (pressed: boolean) => void, siren: (state?: Session) => void) {
  let frames: Session[] = []
  let recording: Recording
  let assessment: ReturnType<typeof assess>
  let position = 0
  let playing = false
  let driver = false

  function update(passedHorn = false) {
    const index = Math.floor(position)
    timeline.value = String(index)
    const frame = frames[index]
    horn(playing && (!!frame.horn || passedHorn))
    siren(playing ? frame : undefined)
    const ruts = frame.world === 'course' && frame.cornerRun?.ruts
    el('timestamp').textContent = seconds(index) + ' / ' + seconds(frames.length - 1) + (ruts ? ' · Urapohjalla ' + ruts.onFloor + '/4 rengasta' : '')
    if (frame.world === 'course' && frame.assists && assistActivity(frame.assists)) el('timestamp').textContent += ' · '+assistActivity(frame.assists)
    if (frame.world === 'night-road') el('timestamp').textContent += frame.highBeam ? ' · Kaukovalot' : ' · Lähivalot'
    if(frame.world==='rural-tour' && frame.thaw) {
      const t=frame.thaw
      el('timestamp').textContent+=' · '+(t.patch===null ? 'Kantava sora' : thawRoad.patches[t.patch].name+' · '+thawWheelNames(t.wheelMask))+' · '+kmh(frame.speed)+' km/h'
    }
    if (frame.world === 'crossing' && frame.season) {
      const wheels = 2 * axlesOnPatch(frame.season,frame.z)
      el('timestamp').textContent += ' · ' + seasonalPatches[frame.season].label + ' renkaiden alla: ' + wheels + '/4 · ' + kmh(frame.speed) + ' km/h'
    }
    if (frame.world === 'roadworks') {
      el('timestamp').textContent += (frame.released ? ' · Ajolupa' : ' · Pysäytysmerkki') + ' · '+workLimit(frame)+' km/h'
    }
    if (frame.world === 'railway') {
      const phase = trainPhase(frame.train)
      el('timestamp').textContent += phase === 'on-road' ? ' · Juna tasoristeyksessä' : phase === 'approach' ? ' · Juna lähestyy' : ' · Rata vapaa'
    }
    if (frame.world === 'lane-change' && frame.rearAmbulance) {
      const a = frame.rearAmbulance
      el('timestamp').textContent += a.passedAt !== null ? ' · Ambulanssi ohitti' : a.braking ? ' · Ambulanssi jarruttaa' : ' · Ambulanssi lähestyy tai ohittaa'
    }
    if (frame.world === 'lane-change' && frame.zipper) {
      const firstAhead = frame.z > frame.trafficZ
      const followerBehind = frame.z < frame.zipper.followerZ
      el('timestamp').textContent += ' · E30 · ' + (firstAhead && followerBehind ? 'Jonon autojen välissä' : firstAhead ? 'Molempien autojen takana' : 'Ensimmäisen auton edellä')
    }
    if (frame.world === 'lane-change' && frame.busLane) {
      const stage = busLaneStage(frame)
      el('timestamp').textContent += stage === 'before' ? ' · Ennen E9.1-merkkiä' : stage === 'after' ? ' · E10.1 ohitettu' : ' · E9.1 · Oikea kaista varattu'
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
    if (lights) el('timestamp').textContent += ' · Oma opastin · ' + lightLabels[lights.player]
    if (frame.world === 'left-turn' && frame.signalOffsetSeconds !== undefined) el('timestamp').textContent += ' · ' + turnLightCaption(frame)
    play.textContent = playing ? 'Pysäytä' : 'Toista'
    camera.textContent = driver ? 'Vaihda yläkuvaan' : 'Vaihda ohjaamoon'
    redraw()
  }
  timeline.addEventListener('input', () => {
    playing = false
    position = timeline.valueAsNumber
    update()
  })
  play.addEventListener('click', () => {
    if (position >= frames.length - 1) position = 0
    playing = !playing
    if (playing) activateAudio()
    update()
  })
  camera.addEventListener('click', () => {
    driver = !driver
    update()
  })
  jump.addEventListener('click', () => {
    const end = frames[frames.length - 1]
    position = (end.world === 'course' ? end.cornerRun?.entry?.tick ?? end.avoidanceStart?.tick : null) ?? end.eventTick ?? (end.world === 'course' ? end.braking?.startTick : null) ?? 0
    playing = false
    update()
  })
  el('rut-change').addEventListener('click', () => {
    const end = frames[frames.length - 1]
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
    driver = true
    observations.selectedIndex = 0
    update()
  })
  return {
    open(record: Recording, atTick?: number, savedReport?: ReturnType<typeof assess>, retry?:RetryEvent, language: LessonLanguage = 'fi') {
      frames = reconstruct(record)
      const end = frames[frames.length - 1]
      recording = record
      assessment = savedReport ?? assess(end)
      const checks = observationLog(frames).map(({tick,gaze}) => ({tick,label:gazeLabels[gaze] as string}))
      observations.labels![0].textContent=end.world==='course' && end.cabin.technical ? 'Havainnot ja tarkastuspäätökset' : 'Katsehavainnot'
      if (end.world === 'course' && end.manual) {
        observations.labels![0].textContent = 'Havainnot, vaihteet ja moottori'
        if (end.manual.hill?.rollbackTick != null) checks.push({tick:end.manual.hill.rollbackTick, label:'Auto vieri alamäkeen'})
        for (const [index, frame] of frames.entries()) {
          const prior = frames[index - 1]
          if (frame.world !== 'course' || !frame.manual || prior?.world !== 'course' || !prior.manual) continue
          if (frame.manual.shift && (frame.gear !== prior.gear || frame.manual.shift.selected !== prior.manual.shift?.selected))
            checks.push({tick:frame.tick, label:frame.gear === 'N' ? 'Vapaa valittu' : 'Vaihde ' + frame.manual.shift.selected + ' valittu'})
          if (frame.manual.shift && frame.manual.shift.engagedAt.at(-1) === frame.tick)
            checks.push({tick:frame.tick, label:'Vaihde ' + frame.manual.shift.selected + ' kytketty ajossa'})
          if (!frame.manual.shift && frame.gear !== prior.gear) checks.push({tick:frame.tick, label:frame.gear === 'N' ? 'Vapaa valittu' : 'Ykkönen valittu'})
          if (frame.manual.running !== prior.manual.running) checks.push({tick:frame.tick,
            label:frame.manual.running ? 'Moottori käynnistettiin' : 'Moottori sammui'})
          if (frame.manual.launched && !prior.manual.launched) checks.push({tick:frame.tick, label:'Kytkin vapautettu ajossa'})
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if(end.world==='roundabout' && end.dual) {
        observations.labels![0].textContent='Havainnot ja kaistanvaihto'
        for(const frame of frames) {
          if(frame.world!=='roundabout' || !frame.dual) continue
          if(frame.dual.changeAt===frame.tick) checks.push({tick:frame.tick,label:'Kaistanvaihto alkoi'})
          if(frame.dual.outerAt===frame.tick) checks.push({tick:frame.tick,label:'Auto ulkokaistalla'})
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
        observations.labels![0].textContent='Havainnot ja autosta poistuminen'
        const offset=end.tick-parked.tick
        const {openedAt,leftAt}=parked.exit
        if(openedAt!==null) checks.push({tick:offset+openedAt,label:'Kuljettajan ovi avattiin'})
        if(leftAt!==null) checks.push({tick:offset+leftAt,label:'Autosta poistuttiin'})
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if(end.world==='course' && end.cabin.technical){
        for(const c of end.cabin.technical) if(c.answer) {
          checks.push({tick:c.answer.tick,label:technicalChecks[c.topic].name+' · '+(c.answer.hold?'korjattava':'hyväksytty ajoon')})
        }
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world === 'motorway') {
        observations.labels![0].textContent = 'Havainnot ja kaistanvaihdot'
        if (end.mergedAt !== null) checks.push({tick:end.mergedAt,label:'Liittyminen päättyi'})
        if (end.exitAt !== null) checks.push({tick:end.exitAt,label:'Auto hidastuskaistalla'})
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
        observations.labels![0].textContent = 'Havainnot ja ambulanssin kulku'
        if (end.rearAmbulance.passedAt !== null) checks.push({tick:end.rearAmbulance.passedAt,label:'Ambulanssin perä ohitti auton'})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'street' && end.traffic.some(a => a.ambulance)) {
        observations.labels![0].textContent = 'Havainnot ja ambulanssin kulku'
        const cleared = frames.find(frame => frame.world === 'street' && frame.traffic.some(a => a.ambulance && ambulanceCleared(a,frame.x)))
        if (cleared) checks.push({tick:cleared.tick,label:'Ambulanssi ohitti ajolinjan'})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if(end.world==='shared-street') {
        if(end.enteredAt!==null) checks.push({tick:end.enteredAt,label:'Kadun aloitusmerkki'})
        if(end.startedAt!==null) checks.push({tick:end.startedAt,label:end.sign==='E28'?'Pyöräilijä lähtee liikkeelle':'Jalankulkija lähtee ylittämään katua'})
        checks.sort((a,b)=>a.tick-b.tick)
      }
      if (end.world === 'roadworks') {
        observations.labels![0].textContent = 'Havainnot ja työmaan liikenteenohjaus'
        if (end.clearedTick !== null) checks.push({tick:end.clearedTick,label:'Vastaantulijan perä ohitti ohjaajan'})
        const permission = frames.find(f => f.world === 'roadworks' && f.released)
        if (permission) checks.push({tick:permission.tick,label:'Liikenteenohjaaja antoi ajoluvan'})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'railway' && end.train) {
        observations.labels![0].textContent = 'Havainnot ja junan kulku'
        const entered = frames.find(f => f.world === 'railway' && trainPhase(f.train) === 'on-road')
        const cleared = frames.find(f => f.world === 'railway' && trainPhase(f.train) === 'clear')
        if (entered) checks.push({tick:entered.tick,label:'Junan keula saapui tielle'})
        if (cleared) checks.push({tick:cleared.tick,label:'Junan perä poistui tieltä'})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'street' && end.tram) {
        observations.labels![0].textContent = 'Havainnot ja raitiovaunun kulku'
        const cleared = frames.find(frame => frame.world === 'street' && frame.tram && tramCleared(frame.tram,frame.x))
        if (cleared) checks.push({tick:cleared.tick,label:'Raitiovaunun perä ohitti ajolinjan'})
        if (end.tram.arrivedAt !== null) checks.push({tick:end.tram.arrivedAt,label:'Raitiovaunu pysähtyi pysäkille'})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'street' && end.turner?.turnStartedAt != null) {
        observations.labels![0].textContent = 'Havainnot ja vastaantulijan käännös'
        checks.push({tick:end.turner.turnStartedAt,label:'Vastaantulija aloitti käännöksen'})
        const brake = frames.find(frame => frame.world === 'street' && frame.brake > 0)
        if (brake) checks.push({tick:brake.tick,label:'Ensimmäinen jarrutus'})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'crossing' && end.runStartedAt != null) {
        observations.labels![0].textContent = 'Havainnot ja suojatien tapahtumat'
        checks.push({tick:end.runStartedAt,label:'Lapsi lähti juoksemaan'})
        const brake = frames.find(frame => frame.world === 'crossing' && frame.brake > 0)
        if (brake) checks.push({tick:brake.tick,label:'Ensimmäinen jarrutus'})
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'night-road') {
        const braking = end.animal && frames.find(f => f.world === 'night-road' && f.brake > 0)
        if (braking) checks.push({tick:braking.tick,label:'Ensimmäinen jarrutus'})
        for (const [i,frame] of frames.entries()) {
          const previous = frames[i-1]
          if (frame.world !== 'night-road' || previous?.world !== 'night-road') continue
          if (frame.highBeam !== previous.highBeam) checks.push({tick:i,label:frame.highBeam ? 'Kaukovalot' : 'Lähivalot'})
          const name = frame.animal ? animalNames[frame.animal.species] : 'Jalankulkija'
          if (i === frame.spottedTick) checks.push({tick:i,label:name+' havaittu'})
          if (i === frame.animal?.startedAt) checks.push({tick:i,label:name+' lähti liikkeelle'})
          if (i === frame.animal?.clearedAt) checks.push({tick:i,label:name+' ohitti ajolinjan'})
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'crossing' && end.season) {
        observations.labels![0].textContent = 'Havainnot, jarrutus ja tienpinta'
        const patch = seasonalPatches[end.season]
        const entry = frames.find(f => f.world === 'crossing' && f.season && axlesOnPatch(f.season,f.z) > 0)
        if (entry) {
          checks.push({tick:entry.tick,label:patch.label + ' · ensimmäiset renkaat liukkaalla · ' + kmh(entry.speed) + ' km/h'})
          const exit = frames.find(f => f.tick > entry.tick && f.world === 'crossing' && f.season && !axlesOnPatch(f.season,f.z))
          if (exit) checks.push({tick:exit.tick,label:'Kaikki renkaat jälleen märällä asfaltilla'})
        }
        if (end.runStartedAt == null) {
          const brake = frames.find(f => f.world === 'crossing' && f.brake > 0)
          if (brake) checks.push({tick:brake.tick,label:'Ensimmäinen jarrutus'})
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.world === 'crossing' && end.glass) {
        observations.labels![0].textContent = 'Havainnot ja huurteenpoisto'
        let blower = false, obscured = true
        for (const frame of frames) {
          if (frame.world !== 'crossing' || !frame.glass) continue
          if (frame.glass.blower !== blower) {
            blower = frame.glass.blower
            checks.push({tick:frame.tick,label:blower ? 'Huurteenpoisto päälle' : 'Huurteenpoisto pois'})
          }
          if (viewObscured(frame.glass) !== obscured) {
            obscured = !obscured
            checks.push({tick:frame.tick,label:obscured ? 'Lasit huurtuivat' : 'Tien reunat näkyvät'})
          }
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      if (end.frontFog !== undefined || end.rearFog !== undefined || end.hazardsSince !== undefined || end.horn !== undefined || end.parkingBrake !== undefined || parked?.exit) {
        if (!parked?.exit) observations.labels![0].textContent = 'Havainnot ja hallintalaitteet'
        let front = false, rear = false, hazards = false, hornHeld = false
        let brakeApplied = false
        for (const frame of frames) {
          const applied = parkingBrakeApplied(frame)
          if (applied !== brakeApplied) {
            brakeApplied = applied
            checks.push({tick:frame.tick,label:applied ? 'Seisontajarru kytketty' : 'Seisontajarru vapautettu'})
          }
          if (!!frame.horn !== hornHeld) {
            hornHeld = !!frame.horn
            checks.push({tick:frame.tick,label:hornHeld ? 'Äänimerkki alkoi' : 'Äänimerkki päättyi'})
          }
          if ((frame.hazardsSince != null) !== hazards) {
            hazards = frame.hazardsSince != null
            checks.push({tick:frame.tick,label:hazards ? 'Hätävilkut päälle' : 'Hätävilkut pois'})
          }
          if (!!frame.frontFog !== front) {
            front = !!frame.frontFog
            checks.push({tick:frame.tick,label:front ? 'Etusumuvalot päälle' : 'Etusumuvalot pois'})
          }
          if (!!frame.rearFog !== rear) {
            rear = !!frame.rearFog
            checks.push({tick:frame.tick,label:rear ? 'Takasumuvalo päälle' : 'Takasumuvalo pois'})
          }
        }
        checks.sort((a,b) => a.tick-b.tick)
      }
      observations.replaceChildren(new Option(checks.length ? 'Siirry havaintoon…' : 'Ei kirjattuja havaintoja', ''))
      for (const {tick,label} of checks) observations.add(new Option(seconds(tick) + ' · ' + label,String(tick)))
      observations.disabled = !checks.length
      timeline.max = String(frames.length - 1)
      const brakeJump = end.eventTick === null && end.world === 'course' && end.braking?.startTick != null
      const avoidanceJump = end.world === 'course' && !!end.avoidanceStart
      el('rut-change').hidden = !(end.world === 'course' && end.cornerRun?.ruts?.firstChange != null)
      const cornerJump = end.world === 'course' && !!end.cornerRun?.entry
      jump.textContent = cornerJump ? 'Näytä kaarteen alku' : avoidanceJump ? 'Näytä väistön alku' : brakeJump ? 'Näytä jarrutuksen alku' : 'Näytä virhehetki'
      jump.hidden = end.eventTick === null && !brakeJump && !avoidanceJump && !cornerJump
      position = Math.max(0, Math.min(end.tick, atTick ?? (end.eventTick ?? 0) - 2 * HZ))
      driver = false
      playing = false
      feedback(end, tick => {
        position = tick
        playing = false
        update()
      }, language === 'fi' ? assessment : undefined,record,retry,language)
      update()
    },
    reportContext() {
      playing = false
      update()
      return { record: recording, tick: Math.floor(position), events: assessment.events }
    },
    pause() {
      if (playing) { playing = false; update() }
    },
    advance(secondsElapsed: number) {
      if (!playing) return
      const first = Math.floor(position) + 1
      position = Math.min(frames.length - 1, position + secondsElapsed * HZ)
      if (position >= frames.length - 1) playing = false
      let passedHorn = false
      for (let i = first; i < Math.floor(position); i++) passedHorn ||= !!frames[i].horn
      update(passedHorn)
    },
    frameAt(tick: number) { return frames[tick] },
    get recording() { return recording },
    get state() { return frames[Math.floor(position)] },
    get head() { return recording.inputs[Math.floor(position) - 1]?.head },
    get camera(): 'above' | 'driver' { return driver ? 'driver' : 'above' },
  }
}
