import {emptyScanSummary,junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialCueText} from '../content/residential-cue-text'
import type {State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {HZ} from '../sim/vehicle'
import type {JunctionReplay} from './junction-replay'

const sides=['left','right'] as const
type Side=typeof sides[number]

export function emptyJunctionGuide(frames:readonly Session[],{moments}:JunctionReplay,language:LessonLanguage) {
  const {entry}=moments
  const copy=junctionReplayText[language]
  const {scan}=copy
  const late:Partial<Record<Side,number>>={}
  const timeline:{tick:number,key:string,label:string}[]=[]
  // The simulator can accept a check on the step that crosses the edge.
  // Never replace an accepted observation with a later glance.
  if(entry!==undefined) for(const frame of frames) {
    if(frame.world!=='street' || frame.tick<=entry) continue
    const {gaze,tick}=frame
    if(gaze!=='left' && gaze!=='right') continue
    if(moments[gaze]!==undefined || late[gaze]!==undefined) continue
    late[gaze]=tick
    timeline.push({tick,key:'late-'+gaze,label:scan.late+' · '+copy[gaze]})
  }

  function timing(side:Side,now:number,edge:number) {
    const tick=moments[side] ?? late[side]
    if(tick===undefined || tick>now) return copy.missing
    if(tick===edge) return scan.entry
    const seconds=(Math.abs(tick-edge)/HZ).toLocaleString(language,{maximumFractionDigits:2})
    return seconds+' s '+(tick<edge ? scan.before : scan.after)
  }

  function describe(frame:State,reading:string) {
    const {tick,sawLeft,sawRight}=frame
    if(entry===undefined || tick<entry) {
      const message=sawLeft && sawRight ? residentialCueText[language].checked :
        sawLeft ? scan.lookRight : sawRight ? scan.lookLeft : copy.phase.emptyApproach
      return {message,reading}
    }
    const lines=sides.map(side=>copy[side]+' · '+timing(side,tick,entry))
    const marker=timeline.find(event=>event.tick===tick)
    const summary=emptyScanSummary(language,frame)
    return {message:marker ? summary+' '+marker.label : summary,reading:[reading,...lines].join('\n')}
  }
  return {timeline,describe}
}
