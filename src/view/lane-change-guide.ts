import {cityReview} from '../content/city-feedback'
import {cockpitGaze} from '../content/cockpit-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {carHalfSize} from '../sim/collisions'
import {ambulanceBody} from '../sim/emergency-vehicle'
import {busLaneStage,lanePreparation,zipperTaper,type LaneChangeState} from '../sim/lane-change'
import type {Session} from '../sim/replay'
import {HZ} from '../sim/vehicle'
import {cityMoments,type CityMoment} from './city-replay'
import {turnLabels} from './kallio-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

const captions={
  fi:{
    title:'Kaistanvaihdon ajoitus',log:'Havainnot ja kaistanvaihto',missing:'Puuttui',expired:'Liian aikaisin',late:'Liian myöhään',
    before:'s ennen vaihtoa',start:'Kaistanvaihto alkoi',
    approach:'Ennen kaistanvaihtoa',changing:'Kaistanvaihto käynnissä',settled:'Auto suorassa uudella kaistalla',abort:'Paluu lähtökaistalle',
    ahead:'edellä',behind:'takana',alongside:'rinnalla',own:'Oma auto',car:'Viereinen auto',first:'Ensimmäinen auto',
    follower:'Toinen auto',ambulance:'Ambulanssi',brake:'Viereinen auto jarruttaa',gap:'Pienin väli',
    compare:'Vertaa peilin, katveen ja vilkun ajankohtia kaistanvaihdon alkuun. Etu- ja takavälit mitataan kadun suunnassa.',
  },
  sv:{
    title:'Tidpunkten för körfältsbytet',log:'Observationer och körfältsbyte',missing:'Saknades',expired:'För tidigt',late:'För sent',
    before:'s före bytet',start:'Körfältsbytet började',
    approach:'Före körfältsbytet',changing:'Körfältsbyte pågår',settled:'Bilen är rak i det nya körfältet',abort:'Tillbaka i det ursprungliga körfältet',
    ahead:'framför',behind:'bakom',alongside:'i höjd med dig',own:'Din bil',car:'Bilen bredvid',first:'Första bilen',
    follower:'Andra bilen',ambulance:'Ambulansen',brake:'Bilen bredvid bromsar',gap:'Minsta avstånd',
    compare:'Jämför när du kontrollerade spegeln och döda vinkeln och när du blinkade med när körfältsbytet började. Avstånden mäts längs gatan.',
  },
  en:{
    title:'Lane change timing',log:'Observations and lane changes',missing:'Missing',expired:'Too early',late:'Too late',
    before:'s before the change',start:'Lane change started',
    approach:'Before the lane change',changing:'Changing lanes',settled:'Straight in the new lane',abort:'Returned to the original lane',
    ahead:'ahead',behind:'behind',alongside:'alongside',own:'Your car',car:'Adjacent car',first:'First car',
    follower:'Second car',ambulance:'Ambulance',brake:'Adjacent car braking',gap:'Closest gap',
    compare:'Compare your mirror, blind spot and signal times with the start of the lane change. Front and rear gaps are measured along the street.',
  },
}

export function laneChangeGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='lane-change') return
  const text=captions[language],city=cityReview[language],lane=city.lane
  const gaze=cockpitGaze[language],signal=turnLabels[language].signal
  const own:Position[]=[],traffic:Position[]=[],extra:Position[]=[]
  const moments:CityMoment[]=[]
  const checks:(CityMoment|{key:string,label:string,missing:string})[]=[]
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const passes=new Map(end.events.filter(e=>e.closePass).map(e=>[e.tick,e.rule]))
  let prior:LaneChangeState|undefined
  let attempt=0
  for(const frame of frames) {
    if(frame.world!=='lane-change') return
    const {x,z,tick,zipper,rearAmbulance:ambulance,target}=frame
    own[tick]={x,z}
    traffic[tick]={x:frame.trafficX,z:frame.trafficZ}
    if(zipper) extra[tick]={x:frame.trafficX,z:zipper.followerZ}
    if(ambulance) extra[tick]={x:ambulance.x,z:ambulance.z}
    const mark=(key:string,label:string)=>moments.push({key:key+'-'+tick,tick,label,view:'above'})
    if(prior) {
      if(frame.signal!==prior.signal) moments.push({tick,key:'indicator-'+tick,label:signal[frame.signal],view:'driver'})
      if(prior.phase==='approach' && frame.phase!=='approach') {
        attempt++
        const ready=lanePreparation(frame)
        const prefix=attempt>1 ? attempt+' · ' : ''
        for(const [kind,at,name] of [
          ['mirror',frame.mirrorTick,gaze[`mirror-${target}`]],
          ['shoulder',frame.shoulderTick,gaze[`shoulder-${target}`]],
          ['signal',frame.signalSince,signal[target]],
        ] as const) {
          const key=kind+'-'+attempt
          if(at===null) checks.push({key:'missing-'+key,label:prefix+name,missing:text.missing})
          else {
            const timing=ready[kind]?'':(kind==='signal'?text.late:text.expired)+' · '
            checks.push({key,tick:at,label:prefix+name+' · '+timing+number.format((tick-at)/HZ)+' '+text.before,view:'driver'})
          }
        }
        mark('start',prefix+text.start)
      }
      if(prior.phase==='changing' && frame.phase==='approach') mark('abort',text.abort)
      if(prior.phase!=='settled' && frame.phase==='settled') mark('settled',text.settled)
      if(frame.trafficBraking && !prior.trafficBraking) mark('brake',text.brake)
      if(ambulance?.braking && !prior.rearAmbulance?.braking) mark('ambulance-brake',lane.braking)
      if(ambulance?.passedAt===tick) mark('passed',lane.rearPassed)
      if(frame.busLane && busLaneStage(frame)!==busLaneStage(prior)) {
        const stage=busLaneStage(frame)
        mark('bus-'+stage,stage==='active'?lane.activeBus:stage==='after'?lane.afterBus:lane.beforeBus)
      }
      if(zipper && prior.z>zipperTaper.signZ && z<=zipperTaper.signZ) mark('zipper','E30')
      const pass=passes.get(tick)
      if(pass) mark('closest',text.gap+' · '+(pass==='ambulanceNearMiss'?text.ambulance:
        pass==='followerNearMiss'?text.follower:zipper?text.first:text.car))
    }
    prior=frame
  }
  const {timeline,observations,advice}=cityMoments(end,language,moments)
  function describe(frame:LaneChangeState) {
    const half=carHalfSize.y*Math.abs(Math.cos(frame.heading))+carHalfSize.x*Math.abs(Math.sin(frame.heading))
    const speed=(v:number)=>Math.round(Math.abs(v)*3.6)+' km/h'
    function other(label:string,z:number,v:number,length=carHalfSize.y) {
      const delta=z-frame.z,gap=Math.abs(delta)-half-length
      const position=gap<=0 ? text.alongside : number.format(gap)+' m '+(delta<0?text.ahead:text.behind)
      return label+' · '+speed(v)+' · '+position
    }
    const lines=[text.own+' · '+speed(frame.speed),other(frame.zipper?text.first:text.car,frame.trafficZ,frame.trafficSpeed)]
    if(frame.zipper) lines.push(other(text.follower,frame.zipper.followerZ,frame.zipper.followerSpeed))
    const a=frame.rearAmbulance
    if(a) lines.push(other(text.ambulance,a.z,a.speed,ambulanceBody.y))
    const hint=frame.busLane?lane.busLaneTip:frame.zipper?lane.zipperTip:a?lane.ambulanceTip:text.compare
    const message=advice(frame.tick) ?? (frame.outcome==='finished' && !frame.events.length?city.laneClear:hint)
    return {label:text[frame.phase],reading:lines.join('\n'),message}
  }
  function project({tick}:LaneChangeState) {
    drawTrace('trace-player',recordedTrace(own,tick))
    drawTrace('trace-traffic',recordedTrace(traffic,tick))
    drawTrace('trace-extra',extra.length?recordedTrace(extra,tick):{past:[],future:[]})
  }
  return {world:'lane-change' as const,title:text.title,checks,timeline,observations,describe,project}
}

export function laneChangeHeading(s:LaneChangeState,language:LessonLanguage) {
  return s.rearAmbulance?cityReview[language].lane.observations:captions[language].log
}
