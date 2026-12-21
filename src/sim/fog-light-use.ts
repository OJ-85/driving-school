import { junctionWinter } from '../content/winter-junction'
import { crossingEnvironment } from './crossing'
import type { Session } from './replay'

// Section 49(4). The simulation does not measure precipitation intensity or
// how much spray, snow or dust obscures a vehicle from behind. Only comment
// when the road exercise has unambiguously clear weather.
export function clearWeatherFogLights(frame: Session) {
  if ((!frame.frontFog && !frame.rearFog) || !frame.speed) return
  switch (frame.world) {
    case 'course':
    case 'roadworks':
      return
    case 'street':
      if (frame.rain || junctionWinter(frame.junction)) return
      break
    case 'rural-tour':
      if (frame.thaw) return
      break
    case 'crossing':
      if (frame.glass || !['day','dusk','night','low-sun'].includes(crossingEnvironment(frame))) return
      break
  }
  return frame.frontFog ? (frame.rearFog ? 'both' : 'front') : 'rear'
}
