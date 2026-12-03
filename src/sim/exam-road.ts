import { crossingPaint } from '../content/crossing-road'
import { examNetwork as route } from '../content/exam-scenarios'
import { roadAlignment } from './road-alignment'

export const examCrosswalk = crossingPaint(-4.1, 4.1, 0, 3)
export { route }

export const roadPose = roadAlignment(route.bends,route.finish)
export function streetIndex(front: number) {
  let index = route.streets.length - 1
  while (index && front < route.streets[index].at) index--
  return index
}
