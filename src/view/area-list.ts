import type { HelsinkiRegion } from '../content/helsinki-regions'
import type { LessonLanguage } from '../content/lesson-translations'

type Text = Record<LessonLanguage, string>

/** One file per area, src/view/areas/<id>.ts, named after data/osm/areas/<id>.json. */
export interface AreaView {
  title: Text
  /** Describes the canvas to screen readers. */
  scene: Text
  /** Where heights and shores come from, when the general note does not fit. */
  note?: Text
  /** The street shown first. */
  street: string
}

const views = import.meta.glob<AreaView>('./areas/*.ts', {eager: true, import: 'default'})
const regions = import.meta.glob<HelsinkiRegion>('../../data/osm/areas/*.json', {eager: true, import: 'region'})

// The extracts are listed by pattern and stay untyped. A plain import makes TypeScript work out the full
// type of every map file, and with all the areas that runs out of memory.
type Extract = { default: unknown }
const extracts = import.meta.glob<Extract>([
  '../../data/osm/*-v*.json', '!**/*-report.json', '!**/*-overrides.json',
  // The drives' own maps are not shown here.
  '!**/kamppi-*.json', '!**/kallio-{v,buildings,bus,church,cross,drive,shared,tram}*.json',
])
type Layer = { version: string }
// The Kallio church area has only a street network and no 3D view.
const networks = import.meta.glob<string>('../../data/osm/areas/*.json', {eager: true, import: 'version'})
const landscapes = import.meta.glob<Layer>(['../../data/osm/areas/*.json', '!**/kallio.json'], {eager: true, import: 'landscape'})
const details = import.meta.glob<Layer>(['../../data/osm/areas/*.json', '!**/kallio.json'], {eager: true, import: 'details'})
const parts = import.meta.glob<Layer>(['../../data/osm/areas/*.json', '!**/kallio.json'], {eager: true, import: 'parts'})

export interface Area extends AreaView {
  id: string
  region: HelsinkiRegion
  /** Network, landscape, details and parts extracts, all on the network's origin. */
  load: () => Promise<Extract[]>
}

/** The imported Helsinki areas with a 3D view. Adding the two area files is enough to list one here. */
export const areas: Area[] = Object.entries(views).map(([path, view]) => {
  const id = path.slice('./areas/'.length, -'.ts'.length)
  const settings = '../../data/osm/areas/' + id + '.json'
  const versions = [networks[settings], landscapes[settings].version, details[settings].version, parts[settings].version]
  return {...view, id, region: regions[settings],
    load: () => Promise.all(versions.map(version => extracts['../../data/osm/' + version + '.json']()))}
})
