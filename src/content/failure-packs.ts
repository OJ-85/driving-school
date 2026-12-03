export const failurePacks = {
  inspection: { title: 'Puutteellinen lähtötarkastus', exercises: ['course-technical-inspection', 'course-inspection'] },
  crossing: { title: 'Vaaratilanne suojatiellä', exercises: ['koivula-pedestrian', 'koivula-stopped-at-crossing', 'koivula-running-child'] },
  yielding: { title: 'Väistämisvirhe risteyksessä', exercises: ['koivula-stop', 'koivula-yield', 'koivula-left-turn'] },
  speed: { title: 'Nopeuden sovittaminen', exercises: ['koivula-school-zone', 'koivula-snowbank-yield', 'peltotie-sudden-stop'] },
  observation: { title: 'Puutteellinen havainnointi', exercises: ['koivula-departure', 'koivula-cycle-turn', 'koivula-lane-change-right'] },
  handling: { title: 'Ajolinjan hallinta', exercises: ['course-steering', 'koivula-narrow-street', 'koivula-lane-change-left'] },
  parking: { title: 'Pysäköinti ja turvallinen poistuminen', exercises: ['course-reverse', 'koivula-parking-square', 'koivula-parking-crosswalk', 'koivula-parking-junction', 'koivula-parking-disc', 'koivula-stop-passenger', 'koivula-park-shopping', 'course-safe-exit'] },
  rural: { title: 'Liittyminen ja kohtaaminen maantiellä', exercises: ['koivula-rural-right', 'koivula-rural-left', 'koivula-overtaking-meet'] },
  route: { title: 'Annetun ajotehtävän loppuun saattaminen', exercises: ['koivula-signposted-koskela', 'koivula-signposted-rantala', 'koivula-parking-angled'] },
} satisfies Record<string, { title: string, exercises: string[] }>

export type FailurePackId = keyof typeof failurePacks

export function isFailurePack(value: string): value is FailurePackId {
  return Object.hasOwn(failurePacks, value)
}
