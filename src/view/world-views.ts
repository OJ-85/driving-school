import { parkingRoads } from '../content/road-scenarios'
import { examFile } from '../content/exam-scenarios'
import { roadPose, route } from '../sim/exam-road'
import type { Session } from '../sim/replay'

type World = Session['world']
type Point = { x: number, z: number }
/** 'car' follows the learner's car; 'scene' frames the exercise's fixed junction or course. */
export type AboveFocus = 'car' | 'scene' | ((state: Session) => Point)

/**
 * Where the overhead replay camera looks, per world. The compiler requires an entry for every
 * world, so a new world (an imported city district) decides its overhead framing here.
 */
export const aboveFocus: { [W in World]: AboveFocus } = {
  kallio: 'car',
  kamppi: 'car',
  parking: state => {
    if(state.world!=='parking') return state
    const {target,crosswalk}=parkingRoads.get(state.scenarioId)!
    // Keep the whole car in shot even on the long approach and in the side street.
    const follow=(car:number,goal:number)=>car+Math.max(-6,Math.min(6,goal-car))
    // Centre the gap so that the replay caption does not cover the first stripe.
    const focusZ=crosswalk ? (state.z+crosswalk.nearZ)/2 : target.z
    return {x:follow(state.x,target.x),z:follow(state.z,focusZ)}
  },
  'night-road': state => ({ x: state.x, z: state.z - 14 }),
  // Keep the rails in frame from the first eligible check until the rear clears.
  railway: state => ({x:state.x,z:state.z-Math.min(14,Math.max(0,state.z/2))}),
  'lane-change': 'car', 'bus-stop': 'car', 'shared-street': 'car', roadworks: 'car',
  // Ease the crossing into the clear area below the mobile HUD by the
  // first pedestrian step. Follow the road tangent through bends.
  'exam-road': state => {
    if(state.world!=='exam-road' || state.parking) return state
    const range=examFile.triggers.walkStartDistance
    const ahead=route.crosswalks.find(at=>at>state.distance && at-state.distance<2*range)
    if(ahead===undefined) return state
    const gap=ahead-state.distance
    return roadPose(state.distance+.68*Math.min(gap,2*range-gap),examFile.spawn.x)
  },
  motorway: 'car', 'rural-entry': 'car', overtaking: 'car', 'free-drive': 'car', signposted: 'car', 'rural-tour': 'car',
  street: 'scene', course: 'scene', departure: 'scene', crossing: 'scene', 'cycle-turn': 'scene', 'left-turn': 'scene',
  // Follow the north exit beyond the ring so the car stays in shot on the longer two-lane route.
  roundabout: state => ({x:0,z:Math.min(3,state.z+25)}),
  'narrow-street': 'scene', school: 'scene',
}
