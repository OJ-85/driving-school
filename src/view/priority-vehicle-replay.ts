import {cityRule} from '../content/city-feedback'
import {junctionFeedback} from '../content/junction-feedback'
import {junctionLabels,junctionPractice} from '../content/junction-practice-text'
import {emptyScanSummary,junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {carHalfSize} from '../sim/collisions'
import {ambulanceCleared,ambulanceEntering} from '../sim/emergency-vehicle'
import {beforeJunction,junctionRules,type State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {tramCleared,tramEntering} from '../sim/tram'
import {crossingSize,junctionGap} from './junction-measurements'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {replayUnits} from './replay-units'

const text={
  fi:{
    front:'Keula ajolinjalla',overlap:'Keula on jo ajolinjallasi. Seuraa, milloin keltaisella merkitty perä ohittaa molemmat katkoviivat.',
    stop:'Vaunu pysähtyi matkustajapysäkille. Tämä pysähdys kuuluu sen reittiin.',
    clear:'Koko ajoneuvo on ohittanut ajolinjasi. Tarkista vielä muu liikenne.',
  },
  sv:{
    front:'Fronten på din körlinje',overlap:'Fronten har nått din körlinje. Se när den gulmarkerade bakänden passerar båda de streckade linjerna.',
    stop:'Spårvagnen stannade vid hållplatsen. Det är ett planerat stopp på rutten.',
    clear:'Hela fordonet har passerat din körlinje. Kontrollera den övriga trafiken.',
  },
  en:{
    front:'Front reached your path',overlap:'The front has reached your path. Watch the rear marked in yellow pass both dashed lines.',
    stop:'The tram has reached its scheduled stop at the platform.',
    clear:'The whole vehicle has cleared your path. Check for other traffic.',
  },
}

const el=(id:string)=>document.getElementById(id)!
const actor=(frame:State)=>frame.tram ?? frame.traffic.find(car=>car.ambulance)

export function priorityVehicleReplay(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='street') return
  const vehicle=actor(end)
  if(!vehicle) return
  const kind=end.tram ? 'tram' : 'ambulance'
  const name=language==='fi' ? (end.tram ? 'Raitiovaunu' : 'Ambulanssi') : junctionLabels[language][kind]
  const direction='direction' in vehicle ? vehicle.direction : 1
  const {x:halfWidth,y:halfLength}=crossingSize(vehicle)
  const copy=text[language],practice=junctionPractice[language],replay=junctionReplayText[language]
  const unit=sharedStreetReplayText[language],{speed,distance}=replayUnits(language)
  const title=name+' · '+junctionFeedback[language][direction===1 ? 'left' : 'right']
  const approach=end.tram ? practice.tramTip : practice.ambulanceTip
  const track:Position[]=[]
  const timeline:{tick:number,key:string,label:string}[]=[]
  let left:number|undefined,right:number|undefined,entry:number|undefined
  let front:number|undefined,rear:number|undefined,closest=0,minimum=Infinity
  for(const frame of frames) {
    if(frame.world!=='street') continue
    const car=actor(frame)!
    const {tick,x}=frame
    track.push({x:car.x,z:car.z})
    if(frame.sawLeft) left ??= tick
    if(frame.sawRight) right ??= tick
    if(!beforeJunction(frame.z)) entry ??= tick
    if('direction' in car) {
      if(ambulanceEntering(car,x)) front ??= tick
      if(ambulanceCleared(car,x)) rear ??= tick
    } else {
      if(tramEntering(car,x)) front ??= tick
      if(tramCleared(car,x)) rear ??= tick
    }
    const gap=junctionGap(frame,car).distance
    if(gap<minimum) {minimum=gap;closest=tick}
  }
  if(front!==undefined) timeline.push({tick:front,key:'vehicle-front',label:copy.front})
  if(rear!==undefined) timeline.push({tick:rear,key:'vehicle-rear',label:end.tram ? practice.tramPassed : practice.ambulancePassed})
  if(entry!==undefined) timeline.push({tick:entry,key:'entry',label:replay.moments.entry})
  const stop=end.tram?.arrivedAt
  if(stop!=null) timeline.push({tick:stop,key:'platform',label:practice.tramStopped})
  // Slowing for a platform is part of the timetable. Only a recorded intervention
  // is evidence that the learner forced the other vehicle to brake.
  const forced=end.events.find(e=>e.rule==='tramYield' || e.rule==='emergencyYield')
  const impact=end.events.find(e=>e.rule==='tramContact' || e.rule==='emergencyContact')
  const near=end.events.find(e=>e.rule==='nearMiss')
  const brakeKey=end.tram ? 'tramYield' : 'emergencyYield'
  const contactKey=end.tram ? 'tramContact' : 'emergencyContact'
  const braking=cityRule('shared',brakeKey,junctionRules[brakeKey],language)
  const collision=cityRule('shared',contactKey,junctionRules[contactKey],language)
  if(forced) timeline.push({tick:forced.tick,key:'forced-brake',label:braking.title})
  if(impact) timeline.push({tick:impact.tick,key:'impact',label:collision.title})
  // The shared measurements already mark the minimum one tick before a near miss is confirmed.
  if(near) timeline.push({tick:near.tick,key:'nearMiss',label:replay.moments.nearMiss})
  if(!impact && !near) timeline.push({tick:closest,key:'closest',label:unit.closest+' · '+distance(minimum)})
  const checks=[
    {key:'left',label:replay.left,tick:left,missing:replay.missing},
    {key:'right',label:replay.right,tick:right,missing:replay.missing},
  ]
  return {title,checks,timeline:timeline.map(event=>({...event,view:'above' as const})),
    describe(frame:State) {
      const {tick}=frame,car=actor(frame)!
      const line=[name,speed(car.speed),unit.gap+' '+distance(junctionGap(frame,car).distance)].join(' · ')
      const missed=frame.events.some(e=>e.rule==='scan') ? emptyScanSummary(language,frame) : ''
      let message=approach
      if(impact?.tick===tick) message=collision.title+'. '+collision.tip
      else if(near && (tick===near.tick || tick===near.tick-1)) message=replay.phase.nearMiss
      else if(stop!=null && frame.tram && tick>=stop && tick<stop+frame.tram.dwellTicks) message=copy.stop
      else if(rear!==undefined && tick>=rear) message=copy.clear
      else if(forced && tick>=forced.tick && car.yielding) message=braking.title+'. '+braking.tip
      else if(front!==undefined && tick>=front) message=copy.overlap
      return {label:title,line,message:[message,missed].filter(Boolean).join(' ')}
    },
    project(frame:State) {
      const car=actor(frame)!
      drawTrace('priority-vehicle',recordedTrace(track,frame.tick,halfLength+.5))
      const body=el('priority-vehicle-body')
      body.setAttribute('x',String(car.x-halfLength))
      body.setAttribute('y',String(car.z-halfWidth))
      body.setAttribute('width',String(2*halfLength))
      body.setAttribute('height',String(2*halfWidth))
      body.setAttribute('stroke',car.yielding || frame.outcome==='collision' ? '#ff755a' : '#8ee8ff')
      const rearLine='M'+(car.x-direction*halfLength)+' '+(car.z-halfWidth-.25)+' v'+(2*halfWidth+.5)
      el('priority-vehicle-rear-outline').setAttribute('d',rearLine)
      el('priority-vehicle-rear').setAttribute('d',rearLine)
      // Mark the swept width of the learner's car without painting over the crossing vehicle.
      const path=[-carHalfSize.x,carHalfSize.x].map(offset=>{
        const x=frame.x+offset
        const start='M'+x+' '+(car.z-halfWidth-3)
        return Math.abs(x-car.x)>halfLength ? start+' v'+(6+2*halfWidth) :
          start+' v3 M'+x+' '+(car.z+halfWidth)+' v3'
      })
      el('priority-vehicle-lane').setAttribute('d',path.join(' '))
      const gap=junctionGap(frame,car)
      el('priority-vehicle-gap').setAttribute('d',gap.distance<=12 ? gap.path : '')
    },
  }
}
