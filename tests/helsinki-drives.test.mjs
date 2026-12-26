import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyTurnOverrides } from '../scripts/import-helsinki.mjs'
import { buildCityRoute, readMap, readSpecs } from '../scripts/build-city-drives'
import { buildCityTraffic } from '../scripts/build-city-traffic'
import { cityDriveIds, cityRoute, cityTraffic } from '../src/content/city-drives'

const data = path => JSON.parse(readFileSync(new URL('../data/osm/' + path, import.meta.url), 'utf8'))
const specs = readSpecs()

describe('Helsinki drive files', () => {
  it('has a file and an exercise for every route', () => {
    expect(readdirSync(new URL('../data/osm/drives/', import.meta.url)).sort()).toEqual([...specs.map(s => s.id + '.json'), 'routes.json', 'traffic', 'traffic.json'].sort())
    expect([...cityDriveIds].sort()).toEqual(specs.map(s => 'helsinki-' + s.id).sort())
  })

  it.each(specs)('builds $id from its imported map', spec => {
    const built = JSON.parse(JSON.stringify(buildCityRoute(spec, readMap(spec.area))))
    expect(built).toEqual(data('drives/' + spec.id + '.json'))
    expect(cityRoute('helsinki-' + spec.id)).toEqual(built)
  })

  it.each(specs)('builds the traffic of $id from its imported map', ({id}) => {
    const built = JSON.parse(JSON.stringify(buildCityTraffic(id)))
    expect(built).toEqual(data('drives/traffic/' + id + '.json'))
    expect(cityTraffic('helsinki-' + id)).toEqual(built)
    expect(built.actors.length).toBeGreaterThan(3)
  })

  it('refuses a route that breaks a turn restriction through several streets', () => {
    const spec = specs.find(s => s.id === 'kruununhaka-pohjoisranta'), map = readMap(spec.area)
    const ban = {id: 1, from: 1041498265, via: {ways: [28321743]}, to: 25623540, restriction: 'no_left_turn'}
    expect(() => buildCityRoute(spec, {...map, turns: [...map.turns, ban]})).toThrow('breaks turn restriction 1')
    expect(() => buildCityRoute(spec, {...map, turns: [...map.turns, {...ban, except: 'motorcar'}]})).not.toThrow()
  })

  it('changes to the turning lane well before the left turn from Mannerheimintie', () => {
    const {lanes, turns} = data('drives/toolonlahti-mannerheimintie.json')
    const last = lanes.filter(l => l.name === 'Mannerheimintie' && l.at > turns[1].start - 90)
    expect(last.every(l => l.lane === 0 && l.arrows[0] === 'left')).toBe(true)
  })

  // Drives are only built where the lane tags agree with each other.
  it.each([...new Set([...specs.map(s => s.area), 'keskusta', 'punavuori', 'etu-toolo'])])('has no open lane conflicts in %s', area => {
    expect(data(area + '-v1-report.json').laneIssues).toEqual([])
  })
})

describe('corrected turn restrictions', () => {
  const relations = () => [{id: 1, tags: {restriction: 'no_u_turn', 'restriction:bus': 'no_right_turn'}}, {id: 2, tags: {restriction: 'only_straight_on'}}]

  it('leaves restrictions without a correction alone', () => {
    const list = relations()
    expect(applyTurnOverrides(list, undefined)).toEqual([])
    expect(applyTurnOverrides(list, {ways: {}})).toEqual([])
    expect(list).toEqual(relations())
  })
  it('replaces and removes tags on the named restriction only', () => {
    const list = relations()
    expect(applyTurnOverrides(list, {relations: {1: {tags: {restriction: 'no_right_turn', except: 'motorcar', 'restriction:bus': null}}}})).toEqual([1])
    expect(list).toEqual([{id: 1, tags: {restriction: 'no_right_turn', except: 'motorcar'}}, relations()[1]])
  })
  it('stops when the restriction has left the map', () => {
    expect(() => applyTurnOverrides(relations(), {relations: {3: {tags: {}}}})).toThrow('3')
  })
  it('bans the daytime left turn from Runeberginkatu to Museokatu for cars', () => {
    const turn = data('etu-toolo-v1.json').turns.find(t => t.id === 21157965)
    expect(turn.restriction).toBe('no_left_turn')
    expect(turn.except).toBeUndefined()
  })
})
