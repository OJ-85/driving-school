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
  /** Network, landscape, details and parts extracts, all on the network's origin. */
  load: () => Promise<{ default: unknown }[]>
}

const views = import.meta.glob<AreaView>('./areas/*.ts', {eager: true, import: 'default'})
const regions = import.meta.glob<HelsinkiRegion>('../../data/osm/areas/*.json', {eager: true, import: 'region'})

export interface Area extends AreaView { id: string, region: HelsinkiRegion }

/** The imported Helsinki areas with a 3D view. Adding the two area files is enough to list one here. */
export const areas: Area[] = Object.entries(views).map(([path, view]) => {
  const id = path.slice('./areas/'.length, -'.ts'.length)
  return {...view, id, region: regions['../../data/osm/areas/' + id + '.json']}
})
