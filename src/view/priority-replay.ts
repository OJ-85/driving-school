import {cockpitGaze} from '../content/cockpit-language'
import {junctionFeedback} from '../content/junction-feedback'
import {emptyScanSummary,junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {priorityRoad} from '../content/priority-road'
import {residentialCueText} from '../content/residential-cue-text'
import {priorityApproach,type State} from '../sim/intersection'
import type {Session} from '../sim/replay'

const text={
  fi:{title:'Missä etuajo-oikeus päättyi?',yielding:'Sivukadun auto väistää',both:'Katso vasemmalle ja oikealle ennen risteystä.'},
  sv:{title:'Var upphörde förkörsrätten?',yielding:'Bilen på sidogatan väjer',both:'Titta åt vänster och höger före korsningen.'},
  en:{title:'Where did the priority road end?',yielding:'Side street traffic gives way',both:'Look left and right before entering the junction.'},
}

export function priorityReplay(frames:readonly Session[],language:LessonLanguage,clearanceTick?:number) {
  const end=frames.at(-1)
  if(end?.world!=='street' || end.junction!=='priority') return
  const copy=text[language],cue=residentialCueText[language],replay=junctionReplayText[language]
  const feedback=junctionFeedback[language]
  const timeline:{key:string,tick:number,label:string}[]=[]
  const checks:{key:string,tick?:number,label:string,missing:string}[]=[]
  const incidents:{tick:number,name:string,message:string}[]=[]
  const streets=priorityRoad.approaches.map(crossing=>({
    crossing,name:crossing.crossTraffic[0].street.name,
    moments:{} as Partial<Record<'left'|'right'|'entry'|'sign'|'yielding'|'passed',number>>,
  }))
  const streetAt=(crossing:typeof streets[number]['crossing'])=>crossing===streets[0].crossing ? streets[0] : streets[1]
  for(const frame of frames) {
    if(frame.world!=='street') continue
    const {tick,z,traffic}=frame
    const {crossing,beforeEntry,beforeSign}=priorityApproach(z)
    const {name,moments}=streetAt(crossing)
    const first=crossing.code==='B1'
    function mark(key:'sign'|'entry'|'yielding'|'passed',label:string) {
      if(moments[key]!==undefined) return
      moments[key]=tick
      timeline.push({tick,key:key+'-'+crossing.code,label:name+' · '+label})
    }
    if(!beforeSign) mark('sign',crossing.code)
    if(!beforeEntry) mark('entry',replay.moments.entry)
    if(frame.sawLeft) moments.left ??= tick
    if(frame.sawRight) moments.right ??= tick
    if(first && traffic.some(car=>car.yieldingAtSign)) mark('yielding',copy.yielding)
    if(tick===clearanceTick) mark('passed',replay.moments.passed)
    for(const event of frame.events) {
      if(event.tick!==tick || !event.side) continue
      const key=event.rule==='priorityEnd' ? 'braking' : event.rule
      if(key!=='collision' && key!=='nearMiss' && key!=='braking') continue
      const vehicle=frame.flow && event.actor!==undefined ? feedback.vehicle+' '+(event.actor+1) : ''
      const label=[name,replay.moments[key],feedback[event.side],vehicle].filter(Boolean).join(' · ')
      timeline.push({key:key+'-'+event.actor,tick,label})
      const message=key==='braking' ? replay.phase.rightBraking : key==='collision' ? replay.phase.signedCollision : replay.phase.nearMiss
      const last=incidents.at(-1)
      if(last?.tick===tick) last.message+=' '+message
      else incidents.push({tick,name,message})
    }
  }
  // Old recordings carried the first pair of checks over to the next street.
  // Never infer a second pair from those flags or score a street not reached.
  if(end.priorityScan) for(const {crossing,name,moments} of streets) {
    for(const side of ['left','right'] as const) {
      if(moments.entry===undefined && moments[side]===undefined) continue
      checks.push({key:side+'-'+crossing.code,tick:moments[side],label:name+' · '+replay[side],missing:replay.missing})
    }
  }
  incidents.reverse()
  return {title:copy.title,timeline,checks,describe(frame:State) {
    const {tick,gaze,sawLeft,sawRight}=frame
    const {name,moments,crossing}=streetAt(priorityApproach(frame.z).crossing)
    const first=crossing.code==='B1'
    const passed=(time?:number)=>time!==undefined && time<=tick
    const sign=passed(moments.sign) ? (first ? cue.priorityRoad : cue.priorityEnd) : (first ? cue.prioritySigns : cue.priorityNext)
    const label=[name,gaze==='left' || gaze==='right' ? cockpitGaze[language][gaze] : passed(moments.sign) && crossing.code].filter(Boolean).join(' · ')
    let observation=''
    if(end.priorityScan) {
      if(passed(moments.entry)) observation=emptyScanSummary(language,frame)
      else if(!sawLeft || !sawRight) observation=sawLeft ? replay.scan.lookRight : sawRight ? replay.scan.lookLeft : copy.both
    }
    const traffic=incidents.find(event=>event.name===name && event.tick<=tick)?.message ??
      (tick===moments.passed ? replay.phase.passed : tick===moments.yielding ? copy.yielding+'.' : '')
    return {label,message:[sign,traffic,observation].filter(Boolean).join(' ')}
  }}
}
