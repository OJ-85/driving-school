import file from './crossings.json'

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

export function readAuthoredCrossing(value: unknown): AuthoredCrossing {
  if (!value || typeof value !== 'object') throw Error('Valitse suojatieharjoituksen JSON-tiedosto.')
  const v = value as Record<string, unknown>
  if (v.formatVersion !== 1 || v.kind !== 'crosswalk') throw Error('Tämä skenaariotiedoston muoto ei ole tuettu.')
  const { template, conditions } = v
  if (typeof template !== 'string' || !Object.hasOwn(crossingTemplates, template) ||
      typeof conditions !== 'string' || !Object.hasOwn(editorConditions, conditions)) throw Error('Tarkista suojatien tilanne ja keli.')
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
  return { formatVersion:1, kind:'crosswalk', template:template as AuthoredCrossing['template'],
    conditions:conditions as AuthoredCrossing['conditions'], title:label('title',100), brief:label('brief',800),
    carKmh:number('carKmh',0,50,'Auton lähtönopeus'), walkerSpeed:number('walkerSpeed',0.1,5,'Jalankulkijan nopeus'),
    pavementOffset:number('pavementOffset',0,2,'Etäisyys reunakivestä') }
}
