import type { LessonLanguage } from '../content/lesson-translations'
import { ruralReview } from '../content/rural-feedback'
import type { Session } from '../sim/replay'
import { ruralEntryClearanceX } from '../sim/rural-entry'
import { turnLabels } from './kallio-replay'

export function ruralEntryReplay(frames:readonly Session[], checks:readonly {tick:number,label:string}[], language:LessonLanguage) {
  const copy=ruralReview[language]
  const labels=new Map<number,string>(), overhead=new Set<number>()
  function add(tick:number,label:string,above=false) {
    const previous=labels.get(tick)
    labels.set(tick,previous ? previous+' · '+label : label)
    if (above) overhead.add(tick)
  }
  for (const {tick,label} of checks) add(tick,label)
  // Each direction has one car. Track by direction because cars leave the traffic array.
  const braked=new Set<number>()
  for (let i=1;i<frames.length;i++) {
    const previous=frames[i-1],frame=frames[i]
    if (previous.world!=='rural-entry' || frame.world!=='rural-entry') continue
    const {tick}=frame
    if (frame.signal!==previous.signal) add(tick,turnLabels[language].signal[frame.signal])
    if (frame.entered && !previous.entered) add(tick,copy.entered,true)
    if (frame.establishedTick===tick) add(tick,copy.established,true)
    for (const car of frame.traffic) {
      const d=car.direction
      if (car.braking && !braked.has(d)) {
        add(tick,d===1 ? copy.brakedLeft : copy.brakedRight,true)
        braked.add(d)
      }
      const before=previous.traffic.find(actor=>actor.direction===d)
      if (before && before.x*d<=ruralEntryClearanceX && car.x*d>ruralEntryClearanceX) {
        add(tick,d===1 ? copy.clearedLeft : copy.clearedRight,true)
      }
    }
  }
  return {labels:new Map([...labels].sort(([a],[b])=>a-b)),overhead}
}
