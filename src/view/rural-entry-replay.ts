import type { LessonLanguage } from '../content/lesson-translations'
import { ruralReview } from '../content/rural-feedback'
import type { Session } from '../sim/replay'
import { ruralEntryClearanceX } from '../sim/rural-entry'
import { turnLabels } from './kallio-replay'

type Moment={tick:number,label:string,above?:boolean}

export function ruralEntryReplay(moments:readonly Moment[],checks:readonly Moment[]) {
  const labels=new Map<number,string>(), overhead=new Set<number>()
  function add(tick:number,label:string,above=false) {
    const previous=labels.get(tick)
    labels.set(tick,previous ? previous+' · '+label : label)
    if (above) overhead.add(tick)
  }
  for (const {tick,label} of checks) add(tick,label)
  for (const {tick,label,above} of moments) add(tick,label,above)
  return {labels:new Map([...labels].sort(([a],[b])=>a-b)),overhead}
}

export function ruralEntryMoments(frames:readonly Session[],language:LessonLanguage) {
  const copy=ruralReview[language]
  const moments:(Moment & {key:string})[]=[]
  // Each direction has one car. Track by direction because cars leave the traffic array.
  const braked=new Set<number>()
  for (let i=1;i<frames.length;i++) {
    const previous=frames[i-1],frame=frames[i]
    if (previous.world!=='rural-entry' || frame.world!=='rural-entry') continue
    const {tick}=frame
    if(tick===previous.tick) continue
    const add=(key:string,label:string,above=true)=>moments.push({key,tick,label,above})
    if (frame.signal!==previous.signal) add('signal-'+tick,turnLabels[language].signal[frame.signal],false)
    if (frame.entered && !previous.entered) add('entry',copy.entered)
    if (frame.establishedTick===tick) add('established',copy.established)
    for (const car of frame.traffic) {
      const d=car.direction
      if (car.braking && !braked.has(d)) {
        add(d===1 ? 'braked-left' : 'braked-right',d===1 ? copy.brakedLeft : copy.brakedRight)
        braked.add(d)
      }
      const before=previous.traffic.find(actor=>actor.direction===d)
      if (before && before.x*d<=ruralEntryClearanceX && car.x*d>ruralEntryClearanceX) {
        add(d===1 ? 'cleared-left' : 'cleared-right',d===1 ? copy.clearedLeft : copy.clearedRight)
      }
    }
  }
  return moments
}
