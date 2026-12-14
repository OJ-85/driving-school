import {cityReview} from '../content/city-feedback'
import {cockpitGaze} from '../content/cockpit-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {parkingExtents} from '../content/parking-road'
import {parkingRoads} from '../content/road-scenarios'
import {collisionEngine} from '../sim/collisions'
import {parking,parkingPosition,rearCheckCurrent,type ParkingState} from '../sim/parking'
import type {Session} from '../sim/replay'
import {cityMoments,type CityMoment} from './city-replay'
import {parkingReplay} from './parking-review'
import {curbGuide} from './curb-guide'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const copy={
  fi:{
    title:'Ajolinja ja pysäköintiruutu',indicator:'Oikea vilkku ennen kääntymistä',rear:'Katse taakse ennen peruutusta',
    missing:'Puuttui',expired:'Liian aikaisin',gap:'Väli viereiseen autoon',closest:'Pienin väli',
    angle:'Suuntaero',limit:'Tavoite enintään',inside:'Varaa reunaan',outside:'Ruudun ulkopuolella',
    tip:'Seuraa auton kulmia. Suorista auto ruudun suuntaiseksi ja tarkista, että koko auto on viivojen sisällä.',
  },
  sv:{
    title:'Körlinje och parkeringsruta',indicator:'Höger blinkers före svängen',rear:'Blick bakåt före backning',
    missing:'Saknades',expired:'För tidigt',gap:'Avstånd till närmaste bil',closest:'Minsta avstånd',
    angle:'Vinkelavvikelse',limit:'Mål högst',inside:'Marginal till kanten',outside:'Utanför rutan',
    tip:'Följ bilens hörn. Räta upp bilen i rutans riktning och kontrollera att hela bilen är innanför linjerna.',
  },
  en:{
    title:'Parking path and bay',indicator:'Right indicator before turning',rear:'Look back before reversing',
    missing:'Missing',expired:'Too early',gap:'Nearest parked car',closest:'Closest gap',
    angle:'Angle to bay',limit:'Target at most',inside:'Margin to edge',outside:'Outside bay',
    tip:'Watch the corners of the car. Line up with the bay and check that the whole car fits inside the lines.',
  },
}

function nearest(s:ParkingState) {
  const {car}=collisionEngine()
  const contacts=parkingRoads.get(s.scenarioId)!.parked.map(p=>car.contactShape(
    {x:s.x,y:s.z},s.heading,car,{x:p.x,y:p.z},p.heading,Math.hypot(s.x-p.x,s.z-p.z)+1))
  return contacts.reduce((a,b)=>a && (!b || a.distance<b.distance) ? a : b,null)
}

function distance(m:number,number:Intl.NumberFormat) {
  return m<=0?'0 cm':m<.01?'< 1 cm':m<1?Math.round(m*100)+' cm':number.format(m)+' m'
}

export function parkingGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='parking') return
  const road=parkingRoads.get(end.scenarioId)!
  const {target}=road,text=copy[language]
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const own:Position[]=[],moments:CityMoment[]=[]
  const checks:(CityMoment|{key:string,label:string,missing:string})[]=[]
  const {labels,overhead,arrival}=parkingReplay(frames,[],language)
  const curb=road.parked.length ? undefined : curbGuide(end,language,arrival)
  let prior:ParkingState|undefined,signal:number|undefined
  let closest:{tick:number,gap:number}|undefined
  for(const frame of frames) {
    if(frame.world!=='parking') return
    const {tick,x,z}=frame
    own[tick]={x,z}
    if(overhead.has(tick)) moments.push({tick,key:'parking-'+tick,label:labels.get(tick)!,view:'above'})
    if(prior && frame.beganTurn && !prior.beganTurn) {
      checks.push(signal===undefined ? {key:'signal',label:text.indicator,missing:text.missing} :
        {key:'signal',label:text.indicator,tick:signal,view:'driver'})
    }
    if(prior && frame.speed<0 && prior.speed>=0) {
      const key='rear-'+tick,last=prior.rearCheckTick
      if(last===null) checks.push({key,label:text.rear,missing:text.missing})
      else {
        const check=frames[last]
        const gaze=check.world==='parking' ? cockpitGaze[language][check.gaze] : ''
        const label=[text.rear,gaze,...(rearCheckCurrent(last,tick)?[]:[text.expired])].join(' · ')
        checks.push({key,label,tick:last,view:'driver'})
      }
    }
    // Both checks apply to the frame immediately before the manoeuvre begins.
    if(frame.signal!==prior?.signal) signal=frame.signal==='right'?tick:undefined
    const gap=curb ? undefined : nearest(frame)?.distance
    if(gap!==undefined && (!closest || gap<closest.gap)) closest={tick,gap}
    prior=frame
  }
  if(closest && closest.gap>0 && end.outcome!=='collision') {
    moments.push({tick:closest.tick,key:'closest',label:text.closest+' · '+distance(closest.gap,number),view:'above'})
  }
  const {timeline,advice}=cityMoments(end,language,moments)
  function describe(frame:ParkingState) {
    if(curb) return curb.describe(frame,advice(frame.tick))
    const {inside,aligned}=parkingPosition(frame)
    const {across,along}=parkingExtents(frame,target)
    const margin=Math.min(target.width/2-across,target.length/2-along)
    const angle=Math.acos(Math.cos(frame.heading-target.heading))*180/Math.PI
    const limit=parking.triggers.maxAlignmentDegrees
    const degrees=!aligned && number.format(angle)===number.format(limit)?'> '+limit:number.format(angle)
    const label=(inside?text.inside:text.outside)+' · '+distance(Math.abs(margin),number)
    const lines=[label,text.angle+' '+degrees+'° · '+text.limit+' '+limit+'°']
    const gap=nearest(frame)
    if(gap) lines.push(text.gap+' · '+distance(gap.distance,number))
    const message=advice(frame.tick) ?? (frame.outcome==='finished' && !frame.events.length?cityReview[language].parkClear:text.tip)
    return {label,reading:lines.join('\n'),message}
  }
  function project(frame:ParkingState) {
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    const bay=document.getElementById('parking-bay')!
    bay.setAttribute('display',curb?'none':'inline')
    const lines=curb?.lines(frame)
    document.getElementById('parking-limit')!.setAttribute('d',lines?.limit ?? '')
    document.getElementById('parking-zone')!.setAttribute('d',lines?.zone ?? '')
    if(lines) {
      document.getElementById('parking-gap')!.setAttribute('d',lines.gap)
      return
    }
    const {width,length,x,z,heading}=target
    bay.setAttribute('transform','translate('+x+' '+z+') rotate('+heading*180/Math.PI+')')
    for(const [key,value] of Object.entries({x:-width/2,y:-length/2,width,height:length})) bay.setAttribute(key,String(value))
    const {inside,aligned}=parkingPosition(frame)
    bay.setAttribute('stroke',inside && aligned?'#61ffb9':'#ffd267')
    const gap=nearest(frame)
    const line=gap && gap.distance>0?'M'+gap.point1.x+' '+gap.point1.y+' L'+gap.point2.x+' '+gap.point2.y:''
    document.getElementById('parking-gap')!.setAttribute('d',line)
  }
  return {world:'parking' as const,title:curb?.title ?? text.title,timeline,checks,observations:[],describe,project}
}
