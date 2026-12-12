import data from '../../data/osm/kallio-bus-stops-v1.json'
import { clipPolyline } from './clip-segment'
import type { LessonLanguage } from './lesson-translations'

export const kallioBusStops=data.stops.map(stop=>({...stop,sidewalk:clipPolyline(stop.sidewalk,[data.width/2,data.height/2])}))
export const stopSidewalkWidth=2
// The extract supplies a point rather than the length of a raised platform or road marking.
export const busStopBayClearance=12
export function busStopLabel(stop:typeof kallioBusStops[number],language:LessonLanguage) {
  const label={fi:'Linja-autopysäkki',sv:'Busshållplats',en:'Bus stop'}[language]
  return label+' '+stop.ref+' · '+(language==='sv' ? stop.sv+' ('+stop.streetSv+')' : stop.name+' ('+stop.street+')')
}
