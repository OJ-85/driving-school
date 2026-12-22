import {cockpitGaze} from '../content/cockpit-language'
import {cityRule} from '../content/city-feedback'
import {curbDepartureText} from '../content/curb-departure-text'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {eventsFor} from '../learning/assessment'
import {besideTrafficPath,departure,departureCheck,departureConflict,departureTrafficPosition,type DepartureState} from '../sim/departure'
import type {Session} from '../sim/replay'
import {HZ} from '../sim/vehicle'
import {turnLabels} from './kallio-replay'
import {nearbyGap} from './nearby-gap'
import {replayUnits} from './replay-units'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const captions={
  fi:{
    title:'Lähtö pysäköintitaskusta',mirror:'Peili',signal:'Vasen vilkku',missing:'Puuttui lähtiessä',
    late:'Myöhässä',at:'liikkeellelähdön hetkellä',after:'liikkeellelähdön jälkeen',
    own:'Oma auto',gap:'Pienin väli',mistake:'Tarkastele virhettä',
    compare:'Vertaa lähtöhetkeä siihen, milloin toinen auto ohitti pysäköintitaskun.',
  },
  sv:{
    title:'Start från parkeringsfickan',mirror:'Spegel',signal:'Vänster blinkers',missing:'Saknades vid start',
    late:'För sent',at:'när bilen började rulla',after:'efter att bilen började rulla',
    own:'Din bil',gap:'Minsta avstånd',mistake:'Granska felet',
    compare:'Jämför tidpunkten då du körde ut med när den andra bilen passerade parkeringsfickan.',
  },
  en:{
    title:'Pulling out from the kerb',mirror:'Mirror',signal:'Left indicator',missing:'Missing at departure',
    late:'Too late',at:'as you started moving',after:'after you started moving',
    own:'Your car',gap:'Closest gap',mistake:'Review the mistake',
    compare:'Compare when you started moving with when the other car passed the parking bay.',
  },
}

type Marker={key:string,tick:number,label:string,view:'above'|'driver'}

export function departureIncidentTick(end:DepartureState,after=0) {
  return end.events.find(e=>e.tick>after && (e.rule==='traffic' || e.rule==='nearMiss' || e.rule==='collision'))?.tick
}

export function departureGap(frame:DepartureState) {
  const other={x:frame.trafficX,z:frame.trafficZ,heading:0}
  // A collision with the kerb leaves a real gap to the other car.
  return nearbyGap(frame,other,'car',frame.events.some(e=>e.rule==='collision'),30)
}

export function departureGuide(frames:readonly Session[],language:LessonLanguage,exampleCar?:string) {
  const end=frames.at(-1)
  if(end?.world!=='departure') return
  const copy=curbDepartureText[language],text=captions[language],gaze=cockpitGaze[language]
  const own:Position[]=[],traffic:Position[]=[]
  const observations:Marker[]=[]
  const late:Marker[]=[]
  let mirror:Marker|undefined,shoulder:Marker|undefined,signal:Marker|undefined
  let lastMirror:Marker|undefined,lastShoulder:Marker|undefined,overlap:number|undefined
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
      // Only a new view counts as another check. Keep late corrections
      // separate even if the driver stops the car again.
      if(frame.movingSince===null && frame.gaze!==prior.gaze) {
        const check=departureCheck(frame.gaze)
        const label=copy.last+' · '+gaze[frame.gaze]
        if(check==='mirror' && prior.mirrorChecked) lastMirror={tick,key:'lastMirror',label,view:'driver'}
        if(check==='shoulder' && prior.shoulderChecked) lastShoulder={tick,key:'lastShoulder',label,view:'driver'}
      }
      if(frame.signal!==prior.signal) {
        const change:Marker={tick,key:'indicator-'+tick,label:turnLabels[language].signal[frame.signal],view:'driver'}
        observations.push(change)
        // Only a continuous left signal starting before movement earns credit.
        if(prior.movingSince===null) signal=frame.signal==='left' && frame.movingSince===null ? change : undefined
      }
      if(tick===frame.movingSince) observations.push({tick,key:'moved',label:exampleCar ? copy.exampleMoved : copy.moved,view:'above'})
      if(overlap===undefined && besideTrafficPath(prior) && !besideTrafficPath(frame)) {
        overlap=tick
        observations.push({tick,key:'overlap',label:copy.overlap,view:'above'})
      }
      if(frame.movingSince!==null) {
        const check=departureCheck(frame.gaze)
        if(check && frame.lateChecks?.[check]===tick) late.push({tick,key:'late-'+check,label:gaze[frame.gaze],view:'driver'})
        if(frame.lateChecks?.signal===tick) late.push({tick,key:'late-signal',label:text.signal,view:'driver'})
      }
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

  if(lastMirror) checks.push(lastMirror)
  if(lastShoulder) checks.push(lastShoulder)
  const timing=new Map<number,string[]>()
  if(end.movingSince!==null) {
    for(const check of checks) {
      if(!('tick' in check)) continue
      const seconds=((end.movingSince-check.tick)/HZ).toLocaleString(language,{maximumFractionDigits:2})
      timing.set(check.tick,[...(timing.get(check.tick) ?? []),check.label+' · '+seconds+' '+copy.before])
    }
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
  // Preserve the actual camera view of a late check. It never replaces a
  // missing preparation or the overhead movement marker on the same tick.
  const delays=new Map<number,string[]>()
  for(const marker of late) {
    const elapsed=marker.tick-end.movingSince!
    const timing=elapsed===0 ? text.at : (elapsed/HZ).toLocaleString(language,{maximumFractionDigits:2})+' s '+text.after
    const label=text.late+' · '+marker.label
    timeline.push({...marker,label})
    delays.set(marker.tick,[...(delays.get(marker.tick) ?? []),label+' · '+timing+'.'])
  }
  timeline.sort((a,b)=>a.tick-b.tick)
  const {distance,speed:preciseSpeed}=replayUnits(language)
  const speed=(v:number)=>Math.abs(v)*3.6<1 ? preciseSpeed(Math.abs(v)) : Math.round(Math.abs(v)*3.6)+' km/h'
  function describe(frame:DepartureState) {
    const position=departureTrafficPosition(frame)
    const label=frame.trafficBraking ? copy.braking : copy.position[position]
    let reading=(exampleCar ?? text.own)+' · '+speed(frame.speed)+'\n'+copy.position[position]+' · '+speed(frame.trafficSpeed)
    const checksAt=timing.get(frame.tick)
    if(checksAt) reading+='\n'+checksAt.join('\n')
    const closest=gaps.get(frame.tick)
    const gap=closest ?? departureGap(frame)?.distance
    if(gap!==undefined) reading+='\n'+(closest===undefined ? sharedStreetReplayText[language].gap : text.gap)+' · '+distance(gap)
    const advice=[...(delays.get(frame.tick) ?? []),...(tips.get(frame.tick) ?? [])]
    const message=advice.length ? advice.join(' ') : (frame.outcome==='timeout'?copy.timeout:
      frame.outcome==='finished' && !tips.size?(exampleCar ? copy.finished : copy.clear):
      frame.tick===overlap?copy.overlapHelp:frame.movingSince===null?
        (departureConflict(frame)?copy.wait:copy.checkLane):text.compare)
    return {label,reading,message}
  }
  function project(frame:DepartureState) {
    const {tick}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    drawTrace('trace-traffic',recordedTrace(traffic,tick))
    document.getElementById('departure-gap')!.setAttribute('d',departureGap(frame)?.path ?? '')
  }
  return {world:'departure' as const,title:text.title,checks,timeline,describe,project,
    observations:observations.map(m=>({...m,above:m.view==='above'}))}
}
