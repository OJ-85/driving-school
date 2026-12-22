import {emptyScanSummary,junctionReplayText} from '../content/junction-replay-text'
import {cockpitGaze,visibilityText} from '../content/cockpit-language'
import {junctionFeedback} from '../content/junction-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialCueText} from '../content/residential-cue-text'
import {junctionWinter,leftViewBlocked} from '../content/winter-junction'
import {junctionNetwork} from '../content/road-scenarios'
import {carHalfSize} from '../sim/collisions'
import type {State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {HZ} from '../sim/vehicle'
import {latestAt,type JunctionReplay} from './junction-replay'
import {rightCarNumber} from './junction-measurements'
import {replayUnits} from './replay-units'

const winterStops={
  fi:{
    hidden:'Pysähdys lumivallin katveessa',open:'Pysähdys näkyvyyden avauduttua',
    hiddenNote:'Lumivalli peitti vielä vasemman sivukadun. Vertaa pysähdystä hetkeen, jolloin näit vallin ohi.',
    openNote:'Pysähdyit kohtaan, josta näki vallin ohi. Vertaa pysähdystä molempien sivukatujen tarkistuksiin.',
  },
  sv:{
    hidden:'Stopp med skymd sikt',open:'Stopp med fri sikt förbi snövallen',
    hiddenNote:'Snövallen skymde fortfarande sidogatan till vänster. Jämför stoppet med när sikten blev fri.',
    openNote:'Du stannade där du kunde se förbi snövallen. Jämför stoppet med kontrollerna åt båda hållen.',
  },
  en:{
    hidden:'Stopped with view blocked',open:'Stopped with view past the snowbank',
    hiddenNote:'The snowbank still hid the street on the left. Compare this stop with the moment the view opened.',
    openNote:'You stopped where you could see past the snowbank. Compare this stop with your checks in both directions.',
  },
}

const sides=['left','right'] as const
type Side=typeof sides[number]

export function junctionScanGuide(frames:readonly Session[],{moments,junction,stream,signed}:JunctionReplay,language:LessonLanguage) {
  const {entry}=moments
  const copy=junctionReplayText[language]
  const {scan}=copy
  const late:Partial<Record<Side,number>>={}
  const repeated:Partial<Record<Side,{tick:number,car:string}>>={}
  const cars=new Map<number,number>()
  const suffix=(n?:number)=>n ? ' · '+junctionFeedback[language].vehicle+' '+n : ''
  const wipers:Record<Side,{tick:number,value:string}[]>={left:[],right:[]}
  const timeline:{tick:number,key:string,label:string}[]=[]
  const winter=junctionWinter(junction)
  const stops=winterStops[language]
  const distance=winter && replayUnits(language).distance
  let hiddenStop:number|undefined,openStop:number|undefined
  let moving=false
  let previous:State['gaze']|undefined
  for(const frame of frames) {
    if(frame.world!=='street') continue
    const {gaze,tick}=frame
    // Keep only the first full stop in each sight condition. Being able to
    // see past the bank and actually checking the side street are distinct.
    if(winter && distance && moving && !frame.speed && (entry===undefined || tick<entry)){
      const gap=distance(frame.z-carHalfSize.y-junctionNetwork.entryZ)
      const hidden=leftViewBlocked(frame.x,frame.z,winter)
      if(hidden && hiddenStop===undefined){
        hiddenStop=tick
        timeline.push({tick,key:'hiddenStop',label:stops.hidden+' · '+gap})
      }
      if(!hidden && openStop===undefined){
        openStop=tick
        timeline.push({tick,key:'openStop',label:stops.open+' · '+gap})
      }
    }
    moving=frame.speed>0
    const newLook=gaze!==previous
    previous=gaze
    if(gaze!=='left' && gaze!=='right') continue
    // A held gaze can span two cars. Only a fresh input starts another look.
    if((junction==='right' || signed) && (entry===undefined || tick<entry)) {
      const number=stream && gaze==='right' ? rightCarNumber(frame) : undefined
      if(number && !cars.has(number)) cars.set(number,tick)
      const first=moments[gaze]
      if(newLook && first!==undefined && tick>first) repeated[gaze]={tick,car:suffix(number)}
    }
    // At the entry tick use the simulator's verdict. Holding a blocked
    // glance past the edge does not constitute a second look.
    if(moments[gaze]===undefined && late[gaze]===undefined && newLook && entry!==undefined && tick>=entry) {
      late[gaze]=tick
      timeline.push({tick,key:'late-'+gaze,label:scan.late+' · '+copy[gaze]})
    }
    if(frame.rain && (tick===(moments[gaze] ?? late[gaze]) || tick===repeated[gaze]?.tick)) {
      const text=visibilityText[language]
      const value=frame.rain.wipers ? text.wipersOn : text.wipersOff
      if(wipers[gaze].at(-1)?.value!==value) wipers[gaze].push({tick,value})
    }
  }

  function timing(tick:number,edge:number) {
    if(tick===edge) return scan.entry
    const seconds=(Math.abs(tick-edge)/HZ).toLocaleString(language,{maximumFractionDigits:2})
    return seconds+' s '+(tick<edge ? scan.before : scan.after)
  }

  let firstCar=''
  for(const [number,tick] of cars) {
    if(tick===moments.right) firstCar=suffix(number)
    else if(tick!==repeated.right?.tick) {
      timeline.push({tick,key:'right-car-'+number,label:cockpitGaze[language].right+suffix(number)})
    }
  }
  const buttons=sides.map(side=>{
    const last=repeated[side]
    if(last) timeline.push({tick:last.tick,key:'last-'+side,label:scan.last+' · '+copy[side]+last.car})
    const label=(last ? scan.first+' · ' : '')+copy[side]+(side==='right' ? firstCar : '')
    const missing=side==='left' && moments.blocked!==undefined ? copy.obscured : copy.missing
    return {key:side,label,tick:moments[side],missing}
  })

  // Format the two readings once. While scrubbing, only reveal a look
  // after its recorded tick and only compare times once the car enters.
  const checks=sides.map(side=>{
    const last=repeated[side]
    const look=last?.tick ?? moments[side] ?? late[side]
    const blocked=side==='left' && moments.blocked!==undefined
    const missing=copy[side]+' · '+(blocked ? copy.obscured : copy.missing)
    const atEdge=look===entry && late[side]===look
    const result=look===undefined || entry===undefined ? missing :
      [copy[side],last && scan.last,atEdge && scan.late,timing(look,entry),wipers[side].at(-1)?.value].filter(Boolean).join(' · ')
    return {look,missing,result}
  })

  function describe(frame:State,reading:string,message:string) {
    const {tick,sawLeft,sawRight}=frame
    if(entry===undefined || tick<entry) {
      if(tick===hiddenStop) message=stops.hiddenNote
      if(tick===openStop) message=stops.openNote
      if(junction==='empty') message=sawLeft && sawRight ? residentialCueText[language].checked :
        sawLeft ? scan.lookRight : sawRight ? scan.lookLeft : copy.phase.emptyApproach
      for(const side of sides) {
        const status=latestAt(wipers[side],tick)
        if(status) reading+='\n'+copy[side]+' · '+status.value
      }
      return {message,reading}
    }
    const lines=checks.map(({look,missing,result})=>look!==undefined && look<=tick ? result : missing)
    const marker=timeline.find(event=>event.tick===tick)
    if(junction==='empty') message=emptyScanSummary(language,frame)
    if(marker) message+=' '+marker.label
    return {message,reading:[reading,...lines].join('\n')}
  }
  return {timeline,buttons,describe}
}
