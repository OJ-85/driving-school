import type { LessonLanguage } from '../content/lesson-translations'
import { ruralTourText } from '../content/rural-tour-text'
import { thawRoad, thawWheelNames } from '../sim/gravel-thaw'
import type { Session } from '../sim/replay'
import { exceedsRuralSpeed, ruralPosition, ruralRoad, ruralTour, type RuralTourState } from '../sim/rural-tour'

const village=ruralTour.scenarios.economy.economy
const limit=village.sections[1].limit
export function ruralSpeed(speed:number,language:LessonLanguage,threshold?:number) {
  const value=Math.abs(speed)*3.6
  const over=threshold!==undefined && exceedsRuralSpeed(speed,threshold) && value<threshold+.05
  return (over ? '> ' : '')+value.toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})
}

export function ruralPracticeFeedback(end:RuralTourState,language:LessonLanguage) {
  const copy=ruralTourText[language], finished=end.outcome==='finished'
  const {thaw,economy}=end
  if (thaw) {
    const body=thawRoad.patches.map((p,index)=>{
      const entry=thaw.entries.find(e=>e.index===index)
      const result=entry ? ruralSpeed(entry.speed,language,thawRoad.targetKmh)+' km/h · '+thawWheelNames(entry.wheelMask,language)
        : end.distance>p.at+p.halfLength+2.2 ? copy.avoided : copy.missed
      return copy.patches[index]+' · '+result+'.'
    }).join(' ')
    return {title:finished ? copy.thawDone : copy.thawStopped, body, tip:copy.target(thawRoad.targetKmh),
      url:thawRoad.reading.url, source:copy.thawReading}
  }
  if (economy) {
    const {minSpeed,maxSpeed,cycles,limitEntry}=economy
    return {title:finished ? copy.arrived : copy.stopped,
      body:copy.summary(ruralSpeed(minSpeed,language)+'–'+ruralSpeed(maxSpeed,language)+' km/h',cycles),
      tip:limitEntry ? copy.atSign(limit,ruralSpeed(limitEntry.speed,language,limit)+' km/h') : copy.beforeSign(limit),
      url:village.reading.url, source:copy.economyReading}
  }
}

export function ruralMoment(frame:RuralTourState,language:LessonLanguage) {
  const copy=ruralTourText[language], t=frame.thaw
  const threshold=t ? t.patch!==null ? thawRoad.targetKmh : thawRoad.sections[0].limit :
    frame.economy ? frame.economy.limitEntry ? limit : village.sections[0].limit : undefined
  const speed=ruralSpeed(frame.speed,language,threshold)+' km/h'
  if (!t) return speed
  const surface=t.patch===null ? copy.firm : copy.patches[t.patch]+' · '+thawWheelNames(t.wheelMask,language)
  return surface+' · '+speed
}

export function practiceMoments(end:RuralTourState,frames:readonly Session[],language:LessonLanguage) {
  const copy=ruralTourText[language]
  const moments:{key:string,tick:number,label:string}[]=[]
  if (end.thaw) {
    for (const [index,patch] of thawRoad.patches.entries()) {
      const entry=end.thaw.entries.find(e=>e.index===index)
      const clear=frames.find(f=>f.world==='rural-tour' && f.distance>patch.at+patch.halfLength+2.2)
      if (entry) moments.push({tick:entry.tick,key:'patch-'+index,label:copy.patches[index]+' · '+copy.first})
      if (clear) moments.push({tick:clear.tick,key:'passed-'+index,label:copy.patches[index]+' · '+copy.passed})
    }
  } else if (end.economy) {
    // A completed cycle consumes the pending brake. Ignore corrections and unfinished cycles.
    for (const event of end.events) {
      if (event.rule!=='speedCycle') continue
      const before=frames[event.tick-1]
      if (before?.world==='rural-tour' && before.economy?.pending) {
        moments.push({tick:before.economy.pending.startTick,key:'cycle-start-'+event.tick,label:copy.cycleStart})
        moments.push({tick:event.tick,key:'cycle-end-'+event.tick,label:copy.cycleEnd})
      }
    }
    const sign=end.economy.limitEntry
    if (sign) moments.push({tick:sign.tick,key:'sign',label:copy.signCheck(limit)+' · '+ruralSpeed(sign.speed,language,limit)+' km/h'})
  }
  return moments
}

export function ruralSignMoments(end:RuralTourState,frames:readonly Session[]) {
  const {sections,pose}=ruralRoad(end)
  const signs:{tick:number,key:string,label:string}[]=[]
  let next=1
  for(const frame of frames) {
    if(next===sections.length) break
    // Only calculate the tangent when the front could have reached the sign.
    if(frame.world!=='rural-tour' || frame.distance+2.2<sections[next].at) continue
    if(ruralPosition(frame,frame.distance,pose(frame.distance)).front<sections[next].at) continue
    const {name,limit}=sections[next]
    signs.push({tick:frame.tick,key:'section-'+next,label:name+' · '+limit+' km/h'})
    next++
  }
  return signs
}

export function ruralTourReplay(end:RuralTourState,frames:readonly Session[],checks:{tick:number,label:string}[],language:LessonLanguage,
  observations?:readonly {tick:number,label:string}[]) {
  const copy=ruralTourText[language], labels=new Map<number,string>()
  function add(tick:number,label:string) {
    const previous=labels.get(tick)
    labels.set(tick,previous ? previous+' · '+label : label)
  }
  for (const {tick,label} of checks) add(tick,label)
  const moments=observations ?? (end.thaw || end.economy ? practiceMoments(end,frames,language) : ruralSignMoments(end,frames))
  for(const {tick,label} of moments) add(tick,label)
  const heading=end.thaw ? copy.thawChecks : end.economy ? copy.speedChecks : copy.sections
  return {heading,labels:new Map([...labels].sort(([a],[b])=>a-b))}
}
