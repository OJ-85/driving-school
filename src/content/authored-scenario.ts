import { nightFieldLimits, type AuthoredNight } from './authored-night'
import nightRoad from './night-road.json'
import { streetUserLimits, type AuthoredSharedStreet } from './authored-shared-street'
import file from './crossings.json'
import junctions from './junctions.json'
import roundabout from './roundabout.json'
import { arrowStartSeconds, turnCarLength, turnLimits, type AuthoredCycleTurn, type AuthoredLeftTurn } from './authored-turns'
import { steeredFiles } from './road-scenarios'
import { isTrafficDensity, type TrafficDensity } from '../sim/junction-flow'

export const crossingTemplates = { walking: 'Avoin suojatie', screened: 'Pakettiauto suojatien edessä', runningChild: 'Tielle juokseva lapsi' }
export const editorConditions = { day:'Päivä', dusk:'Hämärä', night:'Pimeä', 'low-sun':'Matala aurinko', fog:'Sumu', snowfall:'Lumisade', slush:'Kevätsohjo', leaves:'Syysilta ja märät lehdet' }
export interface AuthoredCrossing {
  formatVersion: 1
  kind: 'crosswalk'
  template: keyof typeof crossingTemplates
  conditions: keyof typeof editorConditions
  title: string
  brief: string
  carKmh: number
  walkerSpeed: number
  pavementOffset: number
}

export function crossingDraft(template: AuthoredCrossing['template']): AuthoredCrossing {
  const variant = file.scenarios[template]
  const actor = variant.traffic[0]
  return { formatVersion:1, kind:'crosswalk', template, conditions:'day', title:variant.title, brief:variant.brief,
    carKmh:Math.round(file.spawn.speed * 360) / 100, walkerSpeed:actor.speed, pavementOffset:actor.pavementOffset }
}

export type JunctionTemplate = keyof typeof junctions.scenarios
export interface AuthoredJunction {
  formatVersion: 1
  kind: 'junction'
  template: JunctionTemplate
  title: string
  brief: string
  carKmh: number
  seed: number
  density: 'scripted' | TrafficDensity
}
export type RoundaboutTemplate = Exclude<keyof typeof roundabout.scenarios,'twoLane'>
export interface AuthoredRoundabout {
  formatVersion: 1
  kind: 'roundabout'
  template: RoundaboutTemplate
  title: string
  brief: string
  carKmh: number
  circulatingKmh: number
  entryGapM: number
}
export type AuthoredScenario = AuthoredCrossing | AuthoredJunction | AuthoredRoundabout | AuthoredCycleTurn | AuthoredLeftTurn | AuthoredSharedStreet | AuthoredNight

// The circulating car travels half a lap from the north arm to the player's south arm.
export const circulatingApproachM = Math.PI * roundabout.map.laneRadius
export const maxEntryGapM = Math.floor(circulatingApproachM * 10) / 10
export const maxEntryKmh = {crosswalk:50, junction:43.2, roundabout:32.4, 'cycle-turn':32.4, 'left-turn':32.4, 'night-road':43.2, 'shared-street':steeredFiles['shared-street'].map.approachLimit}

export function roundaboutDraft(template: RoundaboutTemplate): AuthoredRoundabout {
  const {title, brief, traffic} = roundabout.scenarios[template]
  return {formatVersion:1, kind:'roundabout', template, title, brief,
    carKmh:Math.round(roundabout.spawn.speed * 360) / 100, circulatingKmh:Math.round(traffic[0].speed * 360) / 100,
    entryGapM:Math.round((circulatingApproachM - traffic[0].distance) * 10) / 10}
}

export function junctionDraft(template: JunctionTemplate): AuthoredJunction {
  const { title, brief } = junctions.scenarios[template]
  return { formatVersion:1, kind:'junction', template, title, brief, carKmh:Math.round(junctions.spawn.speed * 360) / 100,
    seed:junctions.seed, density:'scripted' }
}

export function adjustableJunction(template: JunctionTemplate) {
  const { traffic } = junctions.scenarios[template]
  return traffic.length > 0 && traffic.every(actor => actor.kind === 'car')
}

export function readAuthoredScenario(value: unknown): AuthoredScenario {
  if (!value || typeof value !== 'object') throw Error('Valitse harjoituksen JSON-tiedosto.')
  const v = value as Record<string, unknown>
  if (v.formatVersion !== 1) throw Error('Tämä skenaariotiedoston muoto ei ole tuettu.')
  const { template, conditions } = v
  function label(key: string, limit: number) {
    const text = v[key]
    if (typeof text !== 'string' || !text.trim() || text.length > limit) throw Error('Tarkista harjoituksen nimi ja ajo-ohje.')
    return text.trim()
  }
  function number(key: string, min: number, max: number, field: string) {
    const n = v[key]
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) throw Error(field + ' on sallitun välin ulkopuolella.')
    return n
  }
  if (v.kind === 'night-road') {
    if (typeof template !== 'string' || !Object.hasOwn(nightRoad.scenarios,template)) throw Error('Tarkista Metsätien tilanne.')
    const common = {formatVersion:1,kind:'night-road',title:label('title',100),brief:label('brief',800),
      carKmh:number('carKmh',0,maxEntryKmh['night-road'],'Auton lähtönopeus')} as const
    function setting(key: keyof typeof nightFieldLimits, name: string) {
      const [min,max] = nightFieldLimits[key]
      return number(key,min,max,name)
    }
    if (template==='meeting') return {...common,template,
      oncomingDistanceM:setting('oncomingDistanceM','Vastaantulijan lähtöetäisyys'),oncomingKmh:setting('oncomingKmh','Vastaantulijan nopeus'),
      walkerDistanceM:setting('walkerDistanceM','Jalankulkijan lähtöetäisyys'),walkerSpeed:number('walkerSpeed',0.1,5,'Jalankulkijan nopeus')}
    return {...common,template:template as Exclude<AuthoredNight['template'],'meeting'>,
      animalDistanceM:setting('animalDistanceM','Eläimen lähtöetäisyys'),animalSpeed:setting('animalSpeed','Eläimen nopeus'),
      triggerDistanceM:setting('triggerDistanceM','Etäisyys liikkeellelähdön hetkellä')}
  }
  if (v.kind === 'shared-street') {
    if (typeof template !== 'string' || !Object.hasOwn(steeredFiles['shared-street'].scenarios, template))
      throw Error('Tarkista katutyyppi.')
    const key = template as AuthoredSharedStreet['template']
    const limits = streetUserLimits(key)
    return {formatVersion:1, kind:v.kind, template:key, title:label('title',100), brief:label('brief',800),
      carKmh:number('carKmh',0,maxEntryKmh[v.kind],'Auton lähtönopeus'),
      streetUserKmh:number('streetUserKmh',limits.minKmh,limits.maxKmh,'Kadun käyttäjän nopeus'),
      distancePastSignM:number('distancePastSignM',0,limits.maxDistanceM,'Matka alkumerkistä')}
  }
  if (v.kind === 'cycle-turn' || v.kind === 'left-turn') {
    if (typeof template !== 'string' || !Object.hasOwn(steeredFiles[v.kind].scenarios,template)) throw Error('Tarkista kääntymistilanne.')
    const common = {formatVersion:1 as const, title:label('title',100), brief:label('brief',800),
      carKmh:number('carKmh',0,maxEntryKmh[v.kind],'Auton lähtönopeus')}
    if (v.kind === 'cycle-turn') return {...common,kind:v.kind,template:template as AuthoredCycleTurn['template'],
      riderKmh:number('riderKmh',1,template === 'scooter' ? 25 : 35,'Pyörätietä ajavan nopeus'),
      riderDistanceM:number('riderDistanceM',0,turnLimits.riderDistance,'Matka pyörätien jatkeelle')}
    const arrow = v.initialArrow
    if (template === 'protected' ? typeof arrow !== 'string' || !Object.hasOwn(arrowStartSeconds,arrow) : arrow !== undefined)
      throw Error('Tarkista nuolivalon alkutila.')
    const firstDistanceM = number('firstDistanceM',turnLimits.nearestOncoming,turnLimits.oncomingDistance-turnCarLength-1,'Ensimmäisen auton etäisyys')
    return {...common,kind:v.kind,template:template as AuthoredLeftTurn['template'],firstDistanceM,
      firstKmh:number('firstKmh',1,turnLimits.oncomingKmh,'Ensimmäisen auton nopeus'),
      secondKmh:number('secondKmh',1,turnLimits.oncomingKmh,'Toisen auton nopeus'),
      oncomingGapM:number('oncomingGapM',1,turnLimits.oncomingDistance-firstDistanceM-turnCarLength,'Autojen väli'),
      ...(template === 'protected' && {initialArrow:arrow as keyof typeof arrowStartSeconds})}
  }
  if (v.kind === 'roundabout') {
    if (typeof template !== 'string' || !Object.hasOwn(roundabout.scenarios,template) || template==='twoLane') throw Error('Tarkista kiertoliittymän poistumissuunta.')
    return {formatVersion:1, kind:'roundabout', template:template as RoundaboutTemplate, title:label('title',100), brief:label('brief',800),
      carKmh:number('carKmh',0,maxEntryKmh.roundabout,'Auton lähtönopeus'),
      circulatingKmh:number('circulatingKmh',1,roundabout.map.limit,'Ympyrässä ajavan nopeus'),
      entryGapM:number('entryGapM',0,maxEntryGapM,'Matka Koivukadun haaralle')}
  }
  if (v.kind === 'junction') {
    if (typeof template !== 'string' || !Object.hasOwn(junctions.scenarios, template)) throw Error('Tarkista risteystilanne.')
    const key = template as JunctionTemplate
    const density = v.density
    if (density !== 'scripted' && (!isTrafficDensity(density) || !adjustableJunction(key))) throw Error('Liikennetiheys ei sovi tähän risteykseen.')
    const seed = number('seed',0,0xffffffff,'Liikenteen siemen')
    if (!Number.isInteger(seed)) throw Error('Liikenteen siemenen tulee olla kokonaisluku.')
    return { formatVersion:1, kind:'junction', template:key, title:label('title',100), brief:label('brief',800),
      carKmh:number('carKmh',0,maxEntryKmh.junction,'Auton lähtönopeus'), seed, density }
  }
  if (v.kind !== 'crosswalk') throw Error('Tämä skenaariotiedoston muoto ei ole tuettu.')
  if (typeof template !== 'string' || !Object.hasOwn(crossingTemplates, template) ||
      typeof conditions !== 'string' || !Object.hasOwn(editorConditions, conditions)) throw Error('Tarkista suojatien tilanne ja keli.')
  return { formatVersion:1, kind:'crosswalk', template:template as AuthoredCrossing['template'],
    conditions:conditions as AuthoredCrossing['conditions'], title:label('title',100), brief:label('brief',800),
    carKmh:number('carKmh',0,maxEntryKmh.crosswalk,'Auton lähtönopeus'), walkerSpeed:number('walkerSpeed',0.1,5,'Jalankulkijan nopeus'),
    pavementOffset:number('pavementOffset',0,2,'Etäisyys reunakivestä') }
}
