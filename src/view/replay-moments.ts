import type { LessonLanguage } from '../content/lesson-translations'

export interface ReplayMoment {
  tick: number
  label: string
  view?: 'driver' | 'above'
}

const labels = {
  fi: {previous:'Edellinen hetki',next:'Seuraava hetki',start:'Ajon alku',end:'Ajon loppu'},
  sv: {previous:'Föregående händelse',next:'Nästa händelse',start:'Körningen börjar',end:'Körningen slutar'},
  en: {previous:'Previous moment',next:'Next moment',start:'Start of drive',end:'End of drive'},
}

// Use one step per recorded tick, even when a check, a guide marker and
// multiple assessment findings coincide. Preserve the guide's camera cue.
export function replayMoments(last:number, language:LessonLanguage, ...groups:readonly ReplayMoment[][]) {
  const copy=labels[language]
  const byTick=new Map<number,{labels:Set<string>,view?:ReplayMoment['view']}>()
  for(const group of [...groups,[{tick:0,label:copy.start},{tick:last,label:copy.end}]]) {
    for(const {tick,label,view} of group) {
      if(!Number.isInteger(tick) || tick<0 || tick>last) continue
      const item=byTick.get(tick) ?? {labels:new Set<string>()}
      item.labels.add(label)
      item.view ??= view
      byTick.set(tick,item)
    }
  }
  const moments=Array.from(byTick,([tick,item])=>({tick,label:[...item.labels].join(' · '),view:item.view}))
    .sort((a,b)=>a.tick-b.tick)
  function step(tick:number,direction:-1|1): ReplayMoment | undefined {
    let low=0, high=moments.length
    while(low<high) {
      const mid=Math.floor((low+high)/2)
      if(moments[mid].tick<tick || (direction===1 && moments[mid].tick===tick)) low=mid+1
      else high=mid
    }
    return moments[direction===1 ? low : low-1]
  }
  return {copy,step,last}
}
