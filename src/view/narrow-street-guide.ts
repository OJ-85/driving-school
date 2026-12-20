import {cockpitGaze} from '../content/cockpit-language'
import {junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {narrowStreetText} from '../content/narrow-street-text'
import {narrowRoad} from '../content/road-scenarios'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {signName} from '../content/sign-name'
import {carHalfSize} from '../sim/collisions'
import {replayUnits} from './replay-units'
import {eventsFor} from '../learning/assessment'
import {approachingLastCar,behindParkedRow,oncomingHasPassed,parkedRowMargin,shouldWaitForOncoming,type NarrowStreetState} from '../sim/narrow-street'
import type {Session} from '../sim/replay'
import {narrowGaps,projectNarrowGaps} from './narrow-street-gaps'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const replayText={
  fi:{
    title:'Kohtaaminen kapealla kadulla',out:'Ennen sivuuttamista',back:'Ennen paluuta',
    own:'Oma auto',other:'Vastaantuleva auto',toSign:'Merkille',
    parked:(n:number)=>n+'. pysäköity auto',remaining:'Perästä autorivin loppuun',past:'Perä ohittanut autorivin',
    mirror:'Peili',cleared:'Autorivi jäi taakse',passed:'Vastaantuleva ohitti sinut',
    before:'Tarkista vasen peili ja katve ennen kuin siirryt sivuuttamaan autoriviä.',
    after:'Tarkista oikea peili ja katve. Odota, että myös auton takaosa on ohittanut viimeisen auton.',
    return:'Näytä oikeaa vilkkua ja palaa omalle puolellesi, kun tilaa on riittävästi.',
  },
  sv:{
    title:'Möte på en smal gata',out:'Före passagen',back:'Före återgången',
    own:'Din bil',other:'Mötande bil',toSign:'Till märket',
    parked:(n:number)=>'Parkerad bil '+n,remaining:'Kvar tills bakänden passerat bilraden',past:'Bakänden förbi bilraden',
    mirror:'Spegel',cleared:'Bilraden är bakom dig',passed:'Den mötande bilen passerade dig',
    before:'Kontrollera vänster spegel och döda vinkeln innan du styr ut förbi bilraden.',
    after:'Kontrollera höger spegel och döda vinkeln. Vänta tills också bakänden har passerat den sista bilen.',
    return:'Blinka höger och återgå till din sida när det finns tillräckligt med utrymme.',
  },
  en:{
    title:'Meeting on a narrow street',out:'Before moving out',back:'Before returning',
    own:'Your car',other:'Oncoming car',toSign:'To sign',
    parked:(n:number)=>'Parked car '+n,remaining:'Distance until rear clears the row',past:'Rear past the row',
    mirror:'Mirror',cleared:'Rear cleared the parked cars',passed:'Oncoming car passed you',
    before:'Check the left mirror and blind spot before moving out to pass the parked cars.',
    after:'Check the right mirror and blind spot. Wait for the rear of your car to clear the last parked car.',
    return:'Signal right and move back to your side when there is enough room.',
  },
}

function incidentKind(rule:NarrowStreetState['events'][number]['rule']) {
  if(rule==='yield' || rule==='signedYield' || rule==='blockedPass' || rule==='oncoming' || rule==='parked') return 'conflict'
  if(rule==='clearance' || rule==='meetingSpace') return 'gap'
}

export function narrowIncidentTick(end:NarrowStreetState,after=0) {
  const events=end.events.filter(e=>e.tick>after)
  return events.find(e=>incidentKind(e.rule)==='conflict')?.tick ?? events.find(e=>incidentKind(e.rule)==='gap')?.tick
}

export function narrowTraffic(frame:NarrowStreetState) {
  if(frame.yieldingAtSign) return frame.oncomingSpeed===0 ? 'waiting' : 'yielding'
  return frame.braking ? 'braking' : 'moving'
}

export function narrowStreetGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='narrow-street') return
  const meeting=narrowRoad.meetings.get(end.scenarioId)
  const sign=meeting?.player.code
  const {speed,distance}=replayUnits(language)
  const gap=sharedStreetReplayText[language].gap
  const events=end.events
  const copy=narrowStreetText[language],text=replayText[language],gaze=cockpitGaze[language]
  const title=sign ? sign+' · '+text.title : text.title
  const own:Position[]=[],oncoming:Position[]=[]
  const observations:{tick:number,key:string,label:string}[]=[]
  const checks:{key:string,tick?:number,label:string,missing:string}[]=[]
  const accepted=new Map<string,{tick:number,label:string}>()
  let previous:NarrowStreetState|undefined
  for(const frame of frames) {
    if(frame.world!=='narrow-street' || previous?.tick===frame.tick) continue
    const {tick,x,z}=frame
    own[tick]={x,z}
    oncoming[tick]={x:frame.oncomingX,z:frame.oncomingZ}
    if(previous) {
      // The simulation only credits checks made in the correct observation window.
      for(const key of ['outMirror','outShoulder','backMirror','backShoulder'] as const) {
        if(frame[key] && !previous[key]) accepted.set(key,{tick,label:gaze[frame.gaze]})
      }
      const mark=(key:string,label:string)=>observations.push({tick,key,label})
      if(frame.movedOut && !previous.movedOut) mark('moved',copy.moved)
      if(frame.returning && !previous.returning) mark('returned',copy.returned)
      if(behindParkedRow(frame) && !behindParkedRow(previous)) mark('cleared',text.cleared)
      if(oncomingHasPassed(frame) && !oncomingHasPassed(previous)) mark('passed',text.passed)
      const traffic=narrowTraffic(frame)
      if(traffic!==narrowTraffic(previous)) mark(traffic,copy.traffic[traffic])
    }
    previous=frame
  }
  for(const side of ['out','back'] as const) {
    const moved=side==='out' ? end.movedOut : end.returning
    for(const kind of ['Mirror','Shoulder'] as const) {
      const key=side+kind,check=accepted.get(key)
      if(!moved && !check) continue
      const fallback=kind==='Mirror' ? text.mirror : gaze[side==='out' ? 'shoulder-left' : 'shoulder-right']
      checks.push({key:check ? key : 'missing-'+key,tick:check?.tick,label:text[side]+' · '+(check?.label ?? fallback),missing:junctionReplayText[language].missing})
    }
  }
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    const {rule,parkedIndex}=end.events[index]
    const key=rule+(parkedIndex ?? '')
    timeline.push({tick,key,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),incidentKind(rule) ? title+'. '+tip : tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)

  function reading(frame:NarrowStreetState) {
    const own=[text.own,speed(Math.abs(frame.speed),narrowRoad.lane.street.limit)],other=[text.other,speed(frame.oncomingSpeed)]
    if(meeting) {
      // Measure along the road from the foremost bumper corner to the sign's
      // station, using the same vehicle envelope as the simulation.
      const front=frame.z-carHalfSize.y*Math.abs(Math.cos(frame.heading))-carHalfSize.x*Math.abs(Math.sin(frame.heading))
      const remaining=front-meeting.player.z
      const opposing=meeting.oncoming.z-frame.oncomingZ-carHalfSize.y
      if(remaining>=0) own.push(text.toSign+' '+distance(remaining))
      if(opposing>=0) other.push(text.toSign+' '+distance(opposing))
      own.push(meeting.player.code+' '+signName(meeting.player.code,language))
      other.push(meeting.oncoming.code+' '+signName(meeting.oncoming.code,language))
    }
    const {parked,oncoming}=narrowGaps(frame,events)
    if(oncoming) other.push(gap+' '+distance(oncoming.distance))
    const rows=[own.join(' · '),other.join(' · ')]
    if(parked) rows.push(text.parked(parked.index+1)+' · '+gap+' '+distance(parked.distance))
    const margin=parkedRowMargin(frame)
    if(approachingLastCar(frame) || (frame.returning && margin<=10)) {
      rows.push((margin>0 ? text.past : text.remaining)+' · '+distance(Math.abs(margin)))
    }
    return rows.join('\n')
  }

  function adviceAt(frame:NarrowStreetState) {
    const label=copy.traffic[narrowTraffic(frame)]
    const tips=advice.get(frame.tick)
    if(tips) return {label,message:tips.join(' ')}
    if(frame.outcome==='timeout') return {label,message:copy.timeout}
    if(frame.outcome==='finished' && frame.events.length===1 && frame.events[0].rule==='speed')
      return {label,message:advice.get(frame.events[0].tick)!.join(' ')}
    if(frame.outcome==='finished') return {label,message:frame.events.length ? copy.review : copy.clean[sign ?? 'unsigned']}
    if(frame.returning) return {label,message:copy.straighten}
    if(behindParkedRow(frame)) return {label,message:text.return}
    if(approachingLastCar(frame)) return {label,message:text.after}
    if(shouldWaitForOncoming(frame)) return {label,message:sign==='B3' ? copy.waitB3 : sign==='B4' ? copy.waitB4 : copy.wait}
    if(frame.movedOut) return {label,message:copy.passing}
    return {label,message:sign ? copy.approach[sign]+' '+text.before : text.before}
  }

  function project(frame:NarrowStreetState,metresPerPixel:number) {
    const {tick}=frame
    drawTrace('trace-player',recordedTrace(own,tick))
    drawTrace('trace-traffic',recordedTrace(oncoming,tick))
    projectNarrowGaps(narrowGaps(frame,events),metresPerPixel,distance)
  }
  function describe(frame:NarrowStreetState) {
    return {...adviceAt(frame),reading:reading(frame)}
  }
  return {world:'narrow-street' as const,title,checks,observations,timeline,describe,project,meeting}
}
