import type { LessonLanguage } from '../content/lesson-translations'
import { ruralTourText } from '../content/rural-tour-text'
import { thawRoad, thawWheelNames } from '../sim/gravel-thaw'
import type { Session } from '../sim/replay'
import { ruralRoad, ruralTour, type RuralTourState } from '../sim/rural-tour'

const village=ruralTour.scenarios.economy.economy
const limit=village.sections[1].limit
const kmh=(speed:number,language:LessonLanguage)=> (Math.abs(speed)*3.6).toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})

export function ruralPracticeFeedback(end:RuralTourState,language:LessonLanguage) {
  const copy=ruralTourText[language], finished=end.outcome==='finished'
  const {thaw,economy}=end
  if (thaw) {
    const body=thawRoad.patches.map((p,index)=>{
      const entry=thaw.entries.find(e=>e.index===index)
      const result=entry ? kmh(entry.speed,language)+' km/h · '+thawWheelNames(entry.wheelMask,language)
        : end.distance>p.at+p.halfLength+2.2 ? copy.avoided : copy.missed
      return copy.patches[index]+' · '+result+'.'
    }).join(' ')
    return {title:finished ? copy.thawDone : copy.thawStopped, body, tip:copy.target(thawRoad.targetKmh),
      url:thawRoad.reading.url, source:copy.thawReading}
  }
  if (economy) {
    const {minSpeed,maxSpeed,cycles,limitEntry}=economy
    return {title:finished ? copy.arrived : copy.stopped,
      body:copy.summary(kmh(minSpeed,language)+'–'+kmh(maxSpeed,language)+' km/h',cycles),
      tip:limitEntry ? copy.atSign(limit,kmh(limitEntry.speed,language)+' km/h') : copy.beforeSign(limit),
      url:village.reading.url, source:copy.economyReading}
  }
}

export function ruralMoment(frame:RuralTourState,language:LessonLanguage) {
  const copy=ruralTourText[language], t=frame.thaw
  const speed=kmh(frame.speed,language)+' km/h'
  if (!t) return speed
  const surface=t.patch===null ? copy.firm : copy.patches[t.patch]+' · '+thawWheelNames(t.wheelMask,language)
  return surface+' · '+speed
}

export function ruralTourReplay(end:RuralTourState,frames:readonly Session[],checks:{tick:number,label:string}[],language:LessonLanguage) {
  const copy=ruralTourText[language], labels=new Map<number,string>()
  function add(tick:number,label:string) {
    const previous=labels.get(tick)
    labels.set(tick,previous ? previous+' · '+label : label)
  }
  for (const {tick,label} of checks) add(tick,label)
  if (end.thaw) {
    for (const [index,patch] of thawRoad.patches.entries()) {
      const entry=end.thaw.entries.find(e=>e.index===index)
      const clear=frames.find(f=>f.world==='rural-tour' && f.distance>patch.at+patch.halfLength+2.2)
      if (entry) add(entry.tick,copy.patches[index]+' · '+copy.first)
      if (clear) add(clear.tick,copy.patches[index]+' · '+copy.passed)
    }
    const brake=frames.find(f=>f.world==='rural-tour' && f.brake>0)
    if (brake) add(brake.tick,copy.brake)
  } else if (end.economy) {
    // A completed cycle consumes the pending brake. Ignore corrections and unfinished cycles.
    for (const event of end.events) {
      if (event.rule!=='speedCycle') continue
      const before=frames[event.tick-1]
      if (before?.world==='rural-tour' && before.economy?.pending) {
        add(before.economy.pending.startTick,copy.cycleStart)
        add(event.tick,copy.cycleEnd)
      }
    }
    const sign=end.economy.limitEntry
    if (sign) add(sign.tick,copy.signCheck(limit)+' · '+kmh(sign.speed,language)+' km/h')
  } else {
    const {sections}=ruralRoad(end)
    let next=1
    for (const frame of frames) {
      if (next===sections.length) break
      if (frame.world!=='rural-tour' || frame.distance+2.2<sections[next].at) continue
      const {name,limit}=sections[next++]
      add(frame.tick,name+' · '+limit+' km/h')
    }
  }
  const heading=end.thaw ? copy.thawChecks : end.economy ? copy.speedChecks : copy.sections
  return {heading,labels:new Map([...labels].sort(([a],[b])=>a-b))}
}
