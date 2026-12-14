import {busStopCue} from '../content/city-cue-text'
import {cityReview} from '../content/city-feedback'
import type {LessonLanguage} from '../content/lesson-translations'
import type {BusStopState} from '../sim/bus-stop'
import {collisionEngine} from '../sim/collisions'
import type {Session} from '../sim/replay'
import {HZ,type Input} from '../sim/vehicle'
import {cityMoments,type CityMoment} from './city-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {brakeLine,brakePressed,startedBraking} from './replay-brake'

const captions={
  fi:{
    title:'Bussin suuntamerkki ja jarrutus',own:'Oma auto',gap:'Korien väli',closest:'Pienin väli',
    brake:'Jarrutus alkoi',stopped:'Pysähdyit',signal:'Vasen vilkku ohjaamosta',
    braking:'Jarru painettuna vilkun syttyessä',delay:'Vilkun syttymisestä jarrutukseen',
    approaching:'Olit bussin takana vasemman vilkun syttyessä. Vertaa jarrutuksesi alkua bussin lähtöön.',
  },
  sv:{
    title:'Bussens blinkers och din inbromsning',own:'Din bil',gap:'Avstånd mellan fordonen',closest:'Minsta avstånd',
    brake:'Inbromsningen började',stopped:'Du stannade',signal:'Vänster blinkers från förarplatsen',
    braking:'Bromsen var nedtryckt när blinkern tändes',delay:'Från blinkers till inbromsning',
    approaching:'Du var bakom bussen när vänster blinkers tändes. Jämför när du började bromsa med när bussen körde ut.',
  },
  en:{
    title:'Bus signals and braking',own:'Your car',gap:'Body clearance',closest:'Closest gap',
    brake:'Braking started',stopped:'You stopped',signal:'Left indicator from the driver’s seat',
    braking:'Brake held when the signal came on',delay:'From signal to braking',
    approaching:'You were behind the bus when it signalled left. Compare when you braked with when the bus pulled out.',
  },
}

// Use the rotated bus body, including the rear corner sweeping out of the bay.
function clearance(s:BusStopState) {
  const {car,bus}=collisionEngine()
  return car.contactShape({x:s.x,y:s.z},s.heading,bus,{x:s.busX,y:s.busZ},s.busHeading,
    Math.hypot(s.x-s.busX,s.z-s.busZ)+1)
}

export function busStopGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='bus-stop') return
  const text=captions[language],city=cityReview[language],bus=city.bus
  const own:Position[]=[],traffic:Position[]=[]
  const moments:CityMoment[]=[],checks:CityMoment[]=[]
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const speed=(v:number)=>Math.round(Math.abs(v)*3.6)+' km/h'
  const distance=(m:number)=>m<=0?'0 cm':m<.01?'< 1 cm':m<1?Math.round(m*100)+' cm':number.format(m)+' m'
  let prior:BusStopState|undefined
  let closest:{tick:number,gap:number}|undefined
  let signal:number|undefined,response:number|undefined
  for(const frame of frames) {
    if(frame.world!=='bus-stop') return
    const {tick,x,z,phase}=frame
    own[tick]={x,z}
    traffic[tick]={x:frame.busX,z:frame.busZ}
    const mark=(key:string,label:string)=>moments.push({key:key+'-'+tick,tick,label,view:'above'})
    if(tick===frame.phaseTick) {
      mark(phase,bus.phases[phase])
      if(phase==='indicating') {
        signal=tick
        checks.push({tick,key:'signal',label:text.signal,view:'driver'})
      }
    }
    if(frame.waiting && !prior?.waiting) mark('waiting',bus.waiting)
    if(startedBraking(inputs,tick)) mark('brake',text.brake)
    if(prior?.speed && !frame.speed) mark('stop',text.stopped)
    // Measure the pedal input, not residual brake pressure after release.
    if(signal!==undefined && response===undefined && phase!=='route' && brakePressed(inputs,tick)) response=tick
    const gap=clearance(frame)?.distance
    if(gap!==undefined && (!closest || gap<closest.gap)) closest={tick,gap}
    prior=frame
  }
  if(closest && closest.gap>0 && end.outcome!=='collision') {
    moments.push({tick:closest.tick,key:'closest',label:text.closest+' · '+distance(closest.gap),view:'above'})
    moments.sort((a,b)=>a.tick-b.tick)
  }
  const {timeline,observations,advice}=cityMoments(end,language,moments)
  function describe(frame:BusStopState) {
    const label=frame.waiting?bus.waiting:bus.phases[frame.phase]
    const gap=clearance(frame)
    const lines=[text.own+' · '+speed(frame.speed),bus.line+' · '+speed(frame.busSpeed)]
    if(gap) lines.push(text.gap+' · '+distance(gap.distance))
    if(signal!==undefined && response!==undefined && frame.tick>=response) {
      lines.push(response===signal?text.braking:text.delay+' · '+number.format((response-signal)/HZ)+' s')
    }
    const message=advice(frame.tick) ?? (frame.outcome==='finished' ? frame.events.length?city.busReview:city.busClear :
      frame.phase==='indicating' && frame.approachingAtSignal ? text.approaching : busStopCue(frame,language))
    return {label,reading:lines.join('\n'),message}
  }
  function project(frame:BusStopState) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    drawTrace('trace-traffic',recordedTrace(traffic,frame.tick,6.3))
    const gap=clearance(frame)
    const line=gap && gap.distance>0?'M'+gap.point1.x+' '+gap.point1.y+' L'+gap.point2.x+' '+gap.point2.y:''
    document.getElementById('bus-gap')!.setAttribute('d',line)
    document.getElementById('bus-brake')!.setAttribute('d',brakeLine(frame,inputs))
  }
  return {world:'bus-stop' as const,title:text.title,timeline,checks,observations,describe,project}
}
