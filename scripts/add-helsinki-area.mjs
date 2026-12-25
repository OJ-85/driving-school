// @ts-check
// Fetches a new Helsinki area from the OSM API, pins it and builds its four extracts (backlog B-100).
// Write data/osm/areas/<id>.json first (id, name, region, goals, streets, bounds, levelsByType, smallLevels, houseLevels),
// then run: node scripts/add-helsinki-area.mjs <id>
// The command refuses an area that is already pinned; updated data needs a new version (data/osm/README.md).
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const id = process.argv[2]
if (!/^[a-z0-9-]+$/.test(id ?? '')) throw Error('Usage: node scripts/add-helsinki-area.mjs <area id>')
const folder = new URL('../data/osm/', import.meta.url)
const settings = new URL('areas/' + id + '.json', folder)
const area = JSON.parse(readFileSync(settings, 'utf8'))
if (area.version) throw Error(id + ' is already pinned as ' + area.version)
if (area.id !== id) throw Error('The settings file names another area: ' + area.id)

const sha256 = (/** @type {Buffer} */ bytes) => createHash('sha256').update(bytes).digest('hex')
const download = mkdtempSync(join(tmpdir(), 'osm-' + id + '-'))
/** @type {{bbox: string, responseSha256: string}[]} */
const tiles = []

// One API call returns at most 50,000 nodes. The API answers 400 above that, so halve the box and try again.
/** @param {number[]} box west, south, east, north */
function fetchBox(box) {
  const bbox = box.join(','), file = join(download, String(tiles.length).padStart(2, '0') + '.json')
  const status = execFileSync('curl', ['-sS', '--compressed', '-m', '240', '--retry', '3', '--retry-delay', '20', '-o', file, '-w', '%{http_code}',
    'https://api.openstreetmap.org/api/0.6/map.json?bbox=' + bbox], {encoding: 'utf8'})
  if (status === '200') {
    const bytes = readFileSync(file)
    JSON.parse(bytes.toString()) // A response cut short must not be pinned.
    tiles.push({bbox, responseSha256: sha256(bytes)})
    console.log('Fetched', bbox)
    return
  }
  if (status !== '400' || tiles.length > 16) throw Error('OSM API answered ' + status + ' for ' + bbox)
  const [w, s, e, n] = box
  const middle = (/** @type {number} */ a, /** @type {number} */ b) => Number(((a + b) / 2).toFixed(5))
  if ((e - w) / 2 > n - s) { fetchBox([w, s, middle(w, e), n]); fetchBox([middle(w, e), s, e, n]) }
  else { fetchBox([w, s, e, middle(s, n)]); fetchBox([w, middle(s, n), e, n]) }
}
const {minlon, minlat, maxlon, maxlat} = area.bounds
fetchBox([minlon, minlat, maxlon, maxlat])

const extracted = new Date().toISOString().slice(0, 10)
const single = tiles.length === 1
const response = single ? {responseSha256: tiles[0].responseSha256} : {}
Object.assign(area, {version: id + '-v1', extracted, ...(single ? response : {tiles})})
for (const layer of ['landscape', 'details', 'parts']) area[layer] = {version: id + '-' + layer + '-v1', extracted, ...response}
const save = () => writeFileSync(settings, JSON.stringify(area, null, 2) + '\n')
save()
const importer = fileURLToPath(new URL('./import-helsinki.mjs', import.meta.url))
const input = single ? join(download, '00.json') : download
execFileSync(process.execPath, [importer, '--area', id, input], {stdio: 'inherit'})
for (const layer of ['landscape', 'details', 'parts'])
  execFileSync(process.execPath, [importer, '--area', id, '--' + layer, input], {stdio: 'inherit'})
for (const layer of [area, area.landscape, area.details, area.parts])
  layer.sourceSha256 = sha256(readFileSync(new URL(layer.version + '.osm.json.gz', folder)))
save()

const report = JSON.parse(readFileSync(new URL(area.version + '-report.json', folder), 'utf8'))
const map = JSON.parse(readFileSync(new URL(area.version + '.json', folder), 'utf8'))
const living = map.roads.filter((/** @type {{highway: string, limit: string | null}} */ road) => road.highway === 'living_street' && !road.limit)
console.log(`${id}: ${map.roads.length} road parts, ${map.buildings.length} buildings, ${tiles.length} API response${single ? '' : 's'} kept in ${download}`)
console.log('Review:', JSON.stringify({laneIssues: report.laneIssues, missingLimit: report.missingLimit.length, unsupportedTurns: report.unsupportedTurns,
  skippedBuildings: report.skippedBuildings.length, livingStreetsWithoutLimit: living.map((/** @type {{id: number}} */ road) => road.id)}, null, 1))
