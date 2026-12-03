import file from './crossings.json'
import junctions from './junctions.json'
import { isTrafficDensity, type TrafficDensity } from '../sim/junction-flow'

export const crossingTemplates = { walking: 'Avoin suojatie', screened: 'Pakettiauto suojatien edessä', runningChild: 'Tielle juokseva lapsi' }
export const editorConditions = { day:'Päivä', dusk:'Hämärä', night:'Pimeä', 'low-sun':'Matala aurinko', fog:'Sumu', snowfall:'Lumisade' }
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
export type AuthoredScenario = AuthoredCrossing | AuthoredJunction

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
  if (v.kind === 'junction') {
    if (typeof template !== 'string' || !Object.hasOwn(junctions.scenarios, template)) throw Error('Tarkista risteystilanne.')
    const key = template as JunctionTemplate
    const density = v.density
    if (density !== 'scripted' && (!isTrafficDensity(density) || !adjustableJunction(key))) throw Error('Liikennetiheys ei sovi tähän risteykseen.')
    const seed = number('seed',0,0xffffffff,'Liikenteen siemen')
    if (!Number.isInteger(seed)) throw Error('Liikenteen siemenen tulee olla kokonaisluku.')
    return { formatVersion:1, kind:'junction', template:key, title:label('title',100), brief:label('brief',800),
      carKmh:number('carKmh',0,43.2,'Auton lähtönopeus'), seed, density }
  }
  if (v.kind !== 'crosswalk') throw Error('Tämä skenaariotiedoston muoto ei ole tuettu.')
  if (typeof template !== 'string' || !Object.hasOwn(crossingTemplates, template) ||
      typeof conditions !== 'string' || !Object.hasOwn(editorConditions, conditions)) throw Error('Tarkista suojatien tilanne ja keli.')
  return { formatVersion:1, kind:'crosswalk', template:template as AuthoredCrossing['template'],
    conditions:conditions as AuthoredCrossing['conditions'], title:label('title',100), brief:label('brief',800),
    carKmh:number('carKmh',0,50,'Auton lähtönopeus'), walkerSpeed:number('walkerSpeed',0.1,5,'Jalankulkijan nopeus'),
    pavementOffset:number('pavementOffset',0,2,'Etäisyys reunakivestä') }
}
