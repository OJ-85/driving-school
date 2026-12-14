import {approachPoint,approachWidth,kallioText,stopZone,streetPosition} from '../content/kallio-approach'
import {arrivalDescription,plannedRoadWidth,recordedKallioRoute,routePoint,routePosition} from '../content/kallio-route-drive'
import type {LessonLanguage} from '../content/lesson-translations'
import {kallioNavigationPhase,kallioPlacement,plannedNavigation,type KallioState} from '../sim/kallio'
import {bodyPoint,type Input} from '../sim/vehicle'
import type {CityMoment} from './city-replay'
import {startedBraking} from './replay-brake'

export const arrivalLabels={
  fi:{title:'Ajolinja ja pysähtyminen',approach:'Pysähdysruutu edessä',brake:'Jarrutus ruudun luona',inside:'Koko auto ruudussa',
    stopped:'Auto pysähtyi ruudun ulkopuolelle',gate:'Siniset maalimerkit',passed:'Ajo maalimerkkien välistä',
    before:'Matkaa ruutuun',toGate:'Matkaa maalille',past:'Maalin jälkeen',back:'Takana',front:'Edessä',left:'Vasemmalla',right:'Oikealla',
    short:'Autoa vielä ruudun ulkopuolella',over:'Ruudun pääty ylittyi',outside:'Kaistan ulkopuolella',angle:'Auto ei ole kadun suuntainen'},
  sv:{title:'Körlinje och stopp',approach:'Stoppruta framför dig',brake:'Inbromsning vid rutan',inside:'Hela bilen i rutan',
    stopped:'Bilen stannade utanför rutan',gate:'Blå målmarkeringar',passed:'Passage mellan målmarkeringarna',
    before:'Till rutan',toGate:'Till målet',past:'Efter målet',back:'Bakom',front:'Framför',left:'Vänster',right:'Höger',
    short:'Kvar utanför rutan',over:'Förbi rutans slut',outside:'Utanför körfältet',angle:'Bilen står snett mot gatan'},
  en:{title:'Path and stopping',approach:'Stopping bay ahead',brake:'Braking at the bay',inside:'Whole car inside the bay',
    stopped:'Stopped outside the bay',gate:'Blue finish markers',passed:'Drove between the finish markers',
    before:'To bay',toGate:'To finish',past:'Past finish',back:'Behind',front:'Ahead',left:'Left',right:'Right',
    short:'Still outside the bay',over:'Beyond the bay',outside:'Outside the lane',angle:'Car angled across the lane'},
}

export function kallioArrivalGuide(end:KallioState,inputs:readonly Input[],language:LessonLanguage) {
  const route=end.route && recordedKallioRoute(end)
  const start=route?.bayStart ?? stopZone.start,finish=route?.bayEnd ?? stopZone.end
  const through=route?.through
  const width=(route?plannedRoadWidth:approachWidth)/2
  const point=(at:number,right:number)=>route?routePoint(route,at,right):approachPoint(at,right)
  const text=arrivalLabels[language]
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const metres=(m:number)=>Math.abs(m)>0 && Math.abs(m)<.01 ? '<1 cm' : number.format(Math.abs(m))+' m'
  const moments:CityMoment[]=[]
  let approaching=false,entered=false,previous:KallioState|undefined
  let braked=false

  function placement(frame:KallioState) {
    const heading=route ? through?routePosition(route,frame).segment.heading:routePoint(route,frame.along).heading :
      streetPosition(frame).heading
    return kallioPlacement(frame,heading,route)
  }

  function capture(frame:KallioState) {
    const {tick,along,speed,outcome}=frame
    const prior=previous
    previous=frame
    if(start-along>25) return
    const mark=(key:string,label:string)=>moments.push({key,label,tick,view:'above'})
    if(!approaching && outcome==='driving') {
      const action=route?plannedNavigation(frame).action:kallioNavigationPhase(frame)
      if(action==='bay' || action==='stop' || action==='through' || action==='church-bay' || action==='church-stop') {
        approaching=true
        mark('destination',through?text.gate:text.approach)
      }
    }
    if(through) {
      if(outcome==='finished') mark('gate-passed',text.passed)
      return
    }
    if(approaching && !braked && startedBraking(inputs,tick) && prior && prior.speed!==0) {
      mark('bay-brake',text.brake)
      braked=true
    }
    if(!entered && along>=start && placement(frame).inside) {
      entered=true
      mark('bay-inside',text.inside)
    }
    if(outcome==='finished') mark('bay-stop',kallioText[language].finish)
    else if(approaching && prior && prior.speed!==0 && speed===0 && outcome==='driving') mark('outside-'+tick,text.stopped)
  }

  function describe(frame:KallioState) {
    const lines:string[]=[]
    const label=moments.filter(m=>m.tick===frame.tick).map(m=>m.label).join(' · ')
    const distance=start-frame.along
    if(distance>25) return {lines,label}
    const {left,right,front,back,aligned}=placement(frame)
    if(through) lines.push((distance>=0?text.toGate:text.past)+' '+metres(distance))
    else if(distance>2.2) lines.push(text.before+' '+metres(distance))
    else {
      const rear=(back<0?text.short:text.back)+' '+metres(back)
      const nose=(front<0?text.over:text.front)+' '+metres(front)
      lines.push(rear+' · '+nose)
    }
    if(distance<=2.2) {
      const edge=(name:string,m:number)=>name+' '+(m<0?text.outside+' ':'')+metres(m)
      lines.push(edge(text.left,left)+' · '+edge(text.right,right))
      if(!aligned) lines.push(text.angle)
    }
    const hint=through && route && label?arrivalDescription(route,language):undefined
    return {lines,label,hint}
  }

  const coordinates=(p:{x:number,z:number})=>p.x+' '+p.z
  const edge=(side:number)=>Array.from({length:Math.ceil(finish-start)+1},(_,i)=>coordinates(point(Math.min(start+i,finish),side)))
  const target='M'+[...edge(0),...edge(width).reverse()].join(' L')+(through?'':' Z')
  function project(frame:KallioState) {
    const near=start-frame.along<=25
    document.getElementById('kallio-bay')!.setAttribute('d',near && !through?target:'')
    document.getElementById('kallio-gate')!.setAttribute('d',near && through?target:'')
    const body=[[-.9,-2.2],[.9,-2.2],[.9,2.2],[-.9,2.2]].map(([x,z])=>coordinates(bodyPoint(frame,x,z)))
    document.getElementById('kallio-body')!.setAttribute('d',near?'M'+body.join(' L')+' Z':'')
  }
  return {capture,describe,project,moments}
}
