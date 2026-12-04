export const driverAssistsSource = {
  title:'Bosch · ABS ja ajonvakautus',
  url:'https://www.bosch-mobility.com/en/mobility-topics/esp-paving-the-way-for-road-safety/',
}

export const stoppingDistanceSource = {
  title:'Liikenneturva · Pysähtymismatka',
  url:'https://extrat.liikenneturva.fi/pysahtymismatka-auto/fi/',
}

// Mean decelerations (m/s²) in Liikenneturva's car stopping-distance calculator.
export const brakingSurfaces = {
  dry:  { label: 'Kuiva asfaltti', conditions: 'Kesä · kuiva tie', deceleration: 9, color: 0x555f60 },
  wet:  { label: 'Märkä asfaltti', conditions: 'Kesä · märkä tie', deceleration: 6, color: 0x384c54 },
  snow: { label: 'Lumi', conditions: 'Talvi · luminen tie', deceleration: 3, color: 0xcbd6d6 },
  ice:  { label: 'Jää', conditions: 'Talvi · jäinen tie', deceleration: 1.5, color: 0x91afbd },
} as const

export type BrakingSurface = keyof typeof brakingSurfaces
export const entrySpeeds = [20, 30, 50] as const
export type EntrySpeed = typeof entrySpeeds[number]
export function isEntrySpeed(value: unknown): value is EntrySpeed {
  return entrySpeeds.some(speed => value === speed)
}

export function isBrakingSurface(surface: unknown): surface is BrakingSurface {
  return typeof surface === 'string' && Object.hasOwn(brakingSurfaces, surface)
}

export function stoppingDistances(speedKmh: number) {
  const speed = speedKmh / 3.6
  // One second to react, followed by braking at constant deceleration.
  return (Object.keys(brakingSurfaces) as BrakingSurface[]).map(surface => {
    const {label,deceleration} = brakingSurfaces[surface]
    const braking = speed ** 2 / (2 * deceleration)
    return { surface, label, reaction: speed, braking, total: speed + braking }
  })
}
