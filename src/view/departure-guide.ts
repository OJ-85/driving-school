import {cockpitGaze} from '../content/cockpit-language'
import {cityRule} from '../content/city-feedback'
import {curbDepartureText} from '../content/curb-departure-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {eventsFor} from '../learning/assessment'
import {departure,departureTrafficPosition,type DepartureState} from '../sim/departure'
import type {Session} from '../sim/replay'
import {turnLabels} from './kallio-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const captions={
  fi:{
    title:'Lähtö pysäköintitaskusta',mirror:'Peili',signal:'Vasen vilkku',missing:'Puuttui lähtiessä',
    own:'Oma auto',other:'Toinen auto',gap:'Pienin väli',mistake:'Tarkastele virhettä',
    compare:'Vertaa lähtöhetkeä siihen, milloin toinen auto ohitti pysäköintitaskun.',
  },
  sv:{
    title:'Start från parkeringsfickan',mirror:'Spegel',signal:'Vänster blinkers',missing:'Saknades vid start',
    own:'Din bil',other:'Den andra bilen',gap:'Minsta avstånd',mistake:'Granska felet',
    compare:'Jämför tidpunkten då du körde ut med när den andra bilen passerade parkeringsfickan.',
  },
  en:{
    title:'Pulling out from the kerb',mirror:'Mirror',signal:'Left indicator',missing:'Missing at departure',
    own:'Your car',other:'Other car',gap:'Closest gap',mistake:'Review the mistake',
    compare:'Compare when you started moving with when the other car passed the parking bay.',
  },
}

type Marker={key:string,tick:number,label:string,view:'above'|'driver'}

export function departureGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='departure') return
  const copy=curbDepartureText[language],text=captions[language],gaze=cockpitGaze[language]
  const own:Position[]=[],traffic:Position[]=[]
  const observations:Marker[]=[]
  let mirror:Marker|undefined,shoulder:Marker|undefined,signal:Marker|undefined
  let prior:DepartureState|undefined
  for(const frame of frames) {
    if(frame.world!=='departure') return
    const {tick,x,z}=frame
    own[tick]={x,z}
    traffic[tick]={x:frame.trafficX,z:frame.trafficZ}
    if(prior) {
      // The raw gaze log also contains late looks and checks to the wrong side.
      if(frame.mirrorChecked && !prior.mirrorChecked) mirror={tick,key:'mirror',label:gaze[frame.gaze],view:'driver'}
      if(frame.shoulderChecked && !prior.shoulderChecked) shoulder={tick,key:'shoulder',label:gaze[frame.gaze],view:'driver'}
      if(frame.signal!==prior.signal) {
        const change:Marker={tick,key:'indicator-'+tick,label:turnLabels[language].signal[frame.signal],view:'driver'}
        observations.push(change)
        // Only a continuous left signal starting before movement earns credit.
        if(prior.movingSince===null) signal=frame.signal==='left' && frame.movingSince===null ? change : undefined
      }
      if(tick===frame.movingSince) observations.push({tick,key:'moved',label:copy.moved,view:'above'})
      const position=departureTrafficPosition(frame)
      if(position!==departureTrafficPosition(prior)) observations.push({tick,key:position+'-'+tick,label:copy.position[position],view:'above'})
      if(frame.trafficBraking && !prior.trafficBraking) observations.push({tick,key:'braking-'+tick,label:copy.braking,view:'above'})
    }
    prior=frame
  }
  const checks:(Marker|{key:string,label:string,missing:string})[]=[]
  for(const [key,label,check] of [['mirror',text.mirror,mirror],['shoulder',gaze['shoulder-left'],shoulder],['signal',text.signal,signal]] as const) {
    if(check) checks.push({...check,key})
    else if(end.movingSince!==null) checks.push({key:'missing-'+key,label,missing:text.missing})
  }

  // A near miss is confirmed after the cars separate, but belongs at the
  // recorded minimum gap. Keep all findings from the same frame together.
  const gaps=new Map<number,number>()
  for(const event of end.events) if(event.closePass) gaps.set(event.tick,event.closePass.gap)
  const timeline=observations.filter(m=>m.view==='above')
  const tips=new Map<number,string[]>()
  for(const event of eventsFor(end,language)) {
    const {tick,tip}=event
    if(!tips.has(tick)) {
      if(gaps.has(tick)) timeline.push({tick,key:'closest-'+tick,label:text.gap,view:'above'})
      else if(!timeline.some(m=>m.tick===tick)) timeline.push({tick,key:'fault-'+tick,label:text.mistake,view:'above'})
    }
    // The speed and gap already have dedicated readouts below the advice.
    const advice=gaps.has(tick) && event.practiceId===end.scenarioId
      ? cityRule('departure','nearMiss',departure.rules.nearMiss,language).tip : tip
    tips.set(tick,[...(tips.get(tick) ?? []),advice])
  }
  timeline.sort((a,b)=>a.tick-b.tick)
  function describe(frame:DepartureState) {
    const position=departureTrafficPosition(frame)
    const label=frame.trafficBraking ? copy.braking : copy.position[position]
    const speed=(v:number)=>Math.round(Math.abs(v)*3.6)+' km/h'
    let reading=text.own+' · '+speed(frame.speed)+'\n'+text.other+' · '+speed(frame.trafficSpeed)
    const gap=gaps.get(frame.tick)
    if(gap!==undefined) reading+='\n'+text.gap+' · '+(gap<.01?'< 1':Math.round(gap*100))+' cm'
    const message=tips.get(frame.tick)?.join(' ') ?? (frame.outcome==='timeout'?copy.timeout:
      frame.outcome==='finished' && !tips.size?copy.clear:frame.movingSince===null?copy.gap[position]:text.compare)
    return {label,reading,message}
  }
  function project({tick}:DepartureState) {
    drawTrace('trace-player',recordedTrace(own,tick))
    drawTrace('trace-traffic',recordedTrace(traffic,tick))
  }
  return {world:'departure' as const,title:text.title,checks,timeline,describe,project,
    observations:observations.map(m=>({...m,above:m.view==='above'}))}
}
