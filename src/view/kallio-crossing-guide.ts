import {clearanceReading} from '../content/junction-feedback'
import {churchCrossing,kallioWalker,kallioWalkerPoint,kallioYieldText,signedCrossingText} from '../content/kallio-crossings'
import type {LessonLanguage} from '../content/lesson-translations'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {collisionEngine,pedestrianRadius} from '../sim/collisions'
import type {KallioState} from '../sim/kallio'
import {cyclistStopAt,kallioRiderPose} from '../sim/kallio-cyclist'
import type {Input} from '../sim/vehicle'
import type {CityMoment} from './city-replay'
import {drawTrace,recordedTrace,sampleTrace,type Position} from './recorded-trace'
import {startedBraking} from './replay-brake'

const labels={
  fi:{start:'Jalankulkija lähti liikkeelle',blocked:'Jalankulkija joutui pysähtymään',wait:'Pyöräilijä pysähtyi',go:'Pyöräilijä lähti uudelleen liikkeelle',brake:'Jarrutus ennen suojatietä'},
  sv:{start:'Fotgängaren började gå',blocked:'Fotgängaren tvingades stanna',wait:'Cyklisten stannade',go:'Cyklisten började cykla igen',brake:'Inbromsning före övergångsstället'},
  en:{start:'Pedestrian started walking',blocked:'Pedestrian forced to stop',wait:'Cyclist stopped',go:'Cyclist set off again',brake:'Braking before the crossing'},
}

function walkers(s:KallioState) {
  return s.pedestrians ?? (s.walker ? [{site:churchCrossing,walker:s.walker}] : [])
}

export function kallioCrossingsGuide(end:KallioState,inputs:readonly Input[],language:LessonLanguage) {
  const copy=sharedStreetReplayText[language],text=labels[language]
  const moments:CityMoment[]=[],rider:Position[]=[]
  const paths=walkers(end).map(()=>new Float64Array(end.tick+1))
  const braked=new Set<number>()
  const signedTicks=new Set<number>()
  const format=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  const distance=(m:number)=>m<=0?'0 cm':m<.01?'<1 cm':m<1?Math.round(m*100)+' cm':format.format(m)+' m'
  for(const {tick,rule,closePass,crossingId} of end.events) {
    if(!closePass || (rule!=='nearMiss' && rule!=='cycleNearMiss')) continue
    // A walker pass is logged on the first frame of separation. The rider
    // tracker already backdates its finding to the measured frame.
    const pedestrian=rule==='nearMiss'
    const label=[pedestrian?copy.walker:copy.rider,copy.closest,clearanceReading(closePass,language)].join(' · ')
    moments.push({tick:pedestrian?tick-1:tick,key:'closest-'+(crossingId ?? churchCrossing.id)+'-'+rule,label,view:'above'})
  }

  let previous:KallioState|undefined
  function capture(frame:KallioState) {
    const {tick,cyclist}=frame
    const prior=previous && walkers(previous)
    for(const [i,{site,walker}] of walkers(frame).entries()) {
      paths[i][tick]=walker.x
      const before=prior?.[i].walker
      if(!before) continue
      const mark=(kind:string,name:string)=>{
        const street='street' in site && (language==='sv'?site.sv ?? site.street:site.street)
        const signed='signId' in site && site.signId!==undefined
        if(signed && kind==='walk') signedTicks.add(tick)
        const label=[name,street,signed && 'E1'].filter(Boolean).join(' · ')
        moments.push({tick,key:kind+'-'+site.id,label,view:'above'})
      }
      if(walker.started && !before.started) mark('walk',text.start)
      if(walker.blocked && !before.blocked) mark('blocked',text.blocked)
      if(!walker.blocked && before.blocked) mark('resume',copy.walking)
      const edge=-kallioWalker.halfWidth-pedestrianRadius
      if(walker.x<=edge && before.x>edge) mark('clear',copy.clear)
      if(!braked.has(i) && startedBraking(inputs,tick)) {
        const [x,z]=site.point
        const ahead=(x-frame.x)*Math.sin(frame.heading)-(z-frame.z)*Math.cos(frame.heading)
        if(ahead>0 && Math.hypot(x-frame.x,z-frame.z)<=30 && (!('at' in site) || site.at>=frame.along && site.at-frame.along<=30)) {
          mark('crossing-brake',text.brake)
          braked.add(i)
        }
      }
    }
    if(cyclist) {
      rider[tick]=kallioRiderPose(cyclist.at)
      if(cyclist.at===cyclistStopAt && previous?.cyclist?.at!==cyclistStopAt)
        moments.push({tick,key:'cycle-wait',label:text.wait,view:'above'})
      if(cyclist.committed && !previous?.cyclist?.committed)
        moments.push({tick,key:'cycle-go',label:text.go,view:'above'})
    }
    previous=frame
  }

  function detail(frame:KallioState) {
    const lines:string[]=[],gaps:string[]=[]
    const {x,z,heading,cyclist}=frame
    function measure(name:string,p:Position,angle?:number) {
      if(Math.hypot(x-p.x,z-p.z)>28) return
      const {car,pedestrian,bicycle}=collisionEngine()
      const hit=car.contactShape({x,y:z},heading,angle===undefined?pedestrian:bicycle,{x:p.x,y:p.z},angle ?? 0,30)
      if(!hit) return
      lines.push(name+' · '+copy.gap+' '+distance(hit.distance))
      if(hit.distance>0) gaps.push('M'+hit.point1.x+' '+hit.point1.y+' L'+hit.point2.x+' '+hit.point2.y)
    }
    for(const {site,walker} of walkers(frame)) {
      if(!walker.started || walker.x===kallioWalker.endX) continue
      measure(copy.walker+('signId' in site && site.signId?' · E1':''),kallioWalkerPoint(walker.x,site))
    }
    if(cyclist && cyclist.at>0) {
      const pose=kallioRiderPose(cyclist.at)
      measure(copy.rider,pose,pose.heading)
    }
    return {lines,gaps}
  }

  function describe(frame:KallioState) {
    const label=moments.filter(m=>m.tick===frame.tick).map(m=>m.label).join(' · ')
    const signed=signedTicks.has(frame.tick)
    const hint=signed?signedCrossingText[language].tip+' '+kallioYieldText[language].cue:undefined
    return {label,hint,lines:detail(frame).lines}
  }

  function project(frame:KallioState) {
    drawTrace('kallio-rider',frame.cyclist?recordedTrace(rider,frame.tick,1):{past:[],future:[]})
    const traces=walkers(frame).map(({site},i)=>sampleTrace(t=>kallioWalkerPoint(paths[i][t],site),frame.tick,end.tick,.4))
    for(const side of ['past','future'] as const) {
      const lines=traces.map(t=>t[side]).filter(points=>points.length>1)
      document.getElementById('kallio-walk-'+side)!.setAttribute('d',lines.map(points=>'M'+points.map(p=>p.x+' '+p.z).join(' L')).join(' '))
    }
    document.getElementById('kallio-gaps')!.setAttribute('d',detail(frame).gaps.join(' '))
  }
  return {capture,describe,project,moments}
}
