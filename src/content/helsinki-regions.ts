import type { LessonLanguage } from './lesson-translations'

// Regions group the Helsinki 3D views in the area picker and are the units of the optional
// offline maps (backlog B-100). An area names its region in data/osm/areas/<id>.json.
export const helsinkiRegions = {
  centre: {fi: 'Keskusta ja eteläinen kantakaupunki', sv: 'Centrum och södra innerstaden', en: 'City centre and south'},
  'inner-north': {fi: 'Pohjoinen kantakaupunki', sv: 'Norra innerstaden', en: 'Inner north'},
  west: {fi: 'Länsi-Helsinki', sv: 'Västra Helsingfors', en: 'West Helsinki'},
  east: {fi: 'Itä-Helsinki', sv: 'Östra Helsingfors', en: 'East Helsinki'},
  vuosaari: {fi: 'Vuosaari ja Kontula', sv: 'Nordsjö och Gårdsbacka', en: 'Vuosaari and Kontula'},
  'north-east': {fi: 'Kehä I ja Koillis-Helsinki', sv: 'Ring I och nordöstra Helsingfors', en: 'Kehä I and north-east'},
  north: {fi: 'Pohjois-Helsinki', sv: 'Norra Helsingfors', en: 'North Helsinki'},
} satisfies Record<string, Record<LessonLanguage, string>>

export type HelsinkiRegion = keyof typeof helsinkiRegions
export const regionIds = Object.keys(helsinkiRegions) as HelsinkiRegion[]
