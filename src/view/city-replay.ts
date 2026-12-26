import type {LessonLanguage} from '../content/lesson-translations'
import {eventsFor} from '../learning/assessment'
import type {Session} from '../sim/replay'

export type CityMoment={tick:number,key:string,label:string,view:'driver'|'above'}

// Build from the completed report. A close pass may be confirmed several
// frames after the minimum gap, and multiple findings can share one frame.
export function cityMoments(end:Extract<Session,{world:'lane-change'|'bus-stop'|'parking'|'kamppi'|'kallio'|'city-drive'}>,language:LessonLanguage,moments:CityMoment[]) {
  const tips=new Map<number,string[]>()
  const timeline=moments.filter(m=>m.view==='above')
  const marked=new Set(timeline.map(m=>m.tick))
  for(const {tick,title,tip} of eventsFor(end,language)) {
    tips.set(tick,[...(tips.get(tick) ?? []),tip])
    if(!marked.has(tick)) {
      timeline.push({tick,key:'fault-'+tick,label:title,view:'above'})
      marked.add(tick)
    }
  }
  timeline.sort((a,b)=>a.tick-b.tick)
  const observations=moments.map(m=>({...m,above:m.view==='above'}))
  return {timeline,observations,advice:(tick:number)=>tips.get(tick)?.join(' ')}
}
