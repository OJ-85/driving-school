import {cityReview} from '../content/city-feedback'
import {cityCueText} from '../content/city-cue-text'
import {cockpitGaze} from '../content/cockpit-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {ambulanceBody} from '../sim/emergency-vehicle'
import {busLaneStage,laneChangeConflict,lanePreparation,laneSpacing,zipperTaper,type LaneChangeState} from '../sim/lane-change'
import type {Session} from '../sim/replay'
import {HZ} from '../sim/vehicle'
import {cityMoments,type CityMoment} from './city-replay'
import {turnLabels} from './kallio-replay'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {replayUnits} from './replay-units'

const captions={
  fi:{
    comparison:'Toinen kaistanvaihto Asemakadulla',firstCheck:'Ensimmäinen tarkistus',
    example:'Keltainen auto päästää viereisen auton ohi. Vertaa ensimmäistä peilitarkistusta viimeiseen ja katso, missä toinen auto oli katvetarkistuksen aikana.',
    zipperExample:'Seuraa molempia autoja. Keltainen auto antaa ensimmäisen mennä ja siirtyy sen taakse ennen toista autoa.',
    busExample:'Keltainen auto päästää viereisen auton ohi ja vaihtaa kaistaa ennen linja-autokaistan alkua.',
    ambulanceExample:'Katso ensin taustapeiliin ja sitten oikeaan sivupeiliin. Seuraa, milloin keltainen auto vaihtaa kaistaa ja ambulanssi ohittaa sen.',
    finished:'Keltainen auto pääsi tavoitekaistalle. Oma tuloksesi säilyi ennallaan.',
    title:'Kaistanvaihdon ajoitus',log:'Havainnot ja kaistanvaihto',missing:'Puuttui',expired:'Liian aikaisin',late:'Liian myöhään',
    before:'s ennen vaihtoa',start:'Kaistanvaihto alkoi',
    approach:'Ennen kaistanvaihtoa',changing:'Kaistanvaihto käynnissä',settled:'Auto suorassa uudella kaistalla',abort:'Paluu lähtökaistalle',
    ahead:'edellä',behind:'takana',alongside:'rinnalla',own:'Oma auto',car:'Viereinen auto',first:'Ensimmäinen auto',
    follower:'Toinen auto',ambulance:'Ambulanssi',brake:'Viereinen auto jarruttaa',gap:'Pienin väli',
    compare:'Vertaa peilin, katveen ja vilkun ajankohtia kaistanvaihdon alkuun. Etu- ja takavälit mitataan kadun suunnassa.',
  },
  sv:{
    comparison:'Ett annat körfältsbyte på Asemakatu',firstCheck:'Första kontrollen',
    example:'Den gula bilen låter bilen bredvid passera. Jämför den första och sista spegelkontrollen och se var den andra bilen var när föraren kontrollerade döda vinkeln.',
    zipperExample:'Följ båda bilarna. Den gula bilen låter den första passera och kör in bakom den, framför den andra bilen.',
    busExample:'Den gula bilen låter bilen bredvid passera och byter körfält innan busskörfältet börjar.',
    ambulanceExample:'Titta först i innerbackspegeln och sedan i höger sidospegel. Se när den gula bilen byter körfält och ambulansen kör förbi.',
    finished:'Den gula bilen nådde rätt körfält. Ditt resultat ändrades inte.',
    title:'Tidpunkten för körfältsbytet',log:'Observationer och körfältsbyte',missing:'Saknades',expired:'För tidigt',late:'För sent',
    before:'s före bytet',start:'Körfältsbytet började',
    approach:'Före körfältsbytet',changing:'Körfältsbyte pågår',settled:'Bilen är rak i det nya körfältet',abort:'Tillbaka i det ursprungliga körfältet',
    ahead:'framför',behind:'bakom',alongside:'i höjd med dig',own:'Din bil',car:'Bilen bredvid',first:'Första bilen',
    follower:'Andra bilen',ambulance:'Ambulansen',brake:'Bilen bredvid bromsar',gap:'Minsta avstånd',
    compare:'Jämför när du kontrollerade spegeln och döda vinkeln och när du blinkade med när körfältsbytet började. Avstånden mäts längs gatan.',
  },
  en:{
    comparison:'Another lane change on Asemakatu',firstCheck:'First check',
    example:'The yellow car lets the adjacent car pass. Compare the first and last mirror checks and see where the other car was during the blind spot check.',
    zipperExample:'Watch both cars. The yellow car lets the first pass, then merges behind it and ahead of the second car.',
    busExample:'The yellow car lets the adjacent car pass and changes lanes before the bus lane begins.',
    ambulanceExample:'Look in the interior mirror first, then the right mirror. Watch when the yellow car changes lanes and when the ambulance passes it.',
    finished:'The yellow car reached the target lane. Your result is unchanged.',
    title:'Lane change timing',log:'Observations and lane changes',missing:'Missing',expired:'Too early',late:'Too late',
    before:'s before the change',start:'Lane change started',
    approach:'Before the lane change',changing:'Changing lanes',settled:'Straight in the new lane',abort:'Returned to the original lane',
    ahead:'ahead',behind:'behind',alongside:'alongside',own:'Your car',car:'Adjacent car',first:'First car',
    follower:'Second car',ambulance:'Ambulance',brake:'Adjacent car braking',gap:'Closest gap',
    compare:'Compare your mirror, blind spot and signal times with the start of the lane change. Front and rear gaps are measured along the street.',
  },
}

export function laneChangeComparison(frame:LaneChangeState,language:LessonLanguage) {
  const copy=captions[language]
  const note=frame.zipper ? copy.zipperExample : frame.busLane ? copy.busExample :
    frame.rearAmbulance ? copy.ambulanceExample : copy.example
  return {title:copy.comparison,note}
}

export function laneChangeGuide(frames:readonly Session[],language:LessonLanguage,exampleCar?:string) {
  const end=frames.at(-1)
  if(end?.world!=='lane-change') return
  const text=captions[language],city=cityReview[language],lane=city.lane
  const gaze=cockpitGaze[language],signal=turnLabels[language].signal
  const own:Position[]=[],traffic:Position[]=[],extra:Position[]=[]
  const moments:CityMoment[]=[]
  const checks:(CityMoment|{key:string,label:string,missing:string})[]=[]
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const {distance}=replayUnits(language)
  const passes=new Map(end.events.filter(e=>e.closePass).map(e=>[e.tick,e.rule]))
  let prior:LaneChangeState|undefined
  let attempt=0
  let firstMirror:number|undefined,repeatedMirror=false,interior:number|undefined
  for(const frame of frames) {
    if(frame.world!=='lane-change') return
    const {x,z,tick,zipper,rearAmbulance:ambulance,target}=frame
    own[tick]={x,z}
    traffic[tick]={x:frame.trafficX,z:frame.trafficZ}
    if(zipper) extra[tick]={x:frame.trafficX,z:zipper.followerZ}
    if(ambulance) extra[tick]={x:ambulance.x,z:ambulance.z}
    const mark=(key:string,label:string)=>moments.push({key:key+'-'+tick,tick,label,view:'above'})
    if(prior) {
      const position=laneSpacing(frame).position
      if(position!==laneSpacing(prior).position && prior.phase!=='settled') {
        mark('adjacent-'+position,(zipper?text.first:text.car)+' · '+text[position])
      }
      if(frame.phase==='approach' && prior.phase==='approach' && frame.gaze!==prior.gaze) {
        if(ambulance && frame.gaze==='mirror-center') interior ??= tick
        if(frame.gaze==='mirror-'+target) {
          repeatedMirror=firstMirror!==undefined
          firstMirror ??= tick
        }
      }
      if(frame.signal!==prior.signal) moments.push({tick,key:'indicator-'+tick,label:signal[frame.signal],view:'driver'})
      if(prior.phase==='approach' && frame.phase!=='approach') {
        attempt++
        const ready=lanePreparation(frame)
        const prefix=attempt>1 ? attempt+' · ' : ''
        if(interior!==undefined) checks.push({key:'interior-'+attempt,tick:interior,label:prefix+gaze['mirror-center'],view:'driver'})
        if(repeatedMirror && firstMirror!==undefined) checks.push({key:'firstMirror-'+attempt,tick:firstMirror,
          label:prefix+text.firstCheck+' · '+gaze[`mirror-${target}`],view:'driver'})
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
      if(prior.phase==='changing' && frame.phase==='approach') {
        mark('abort',text.abort)
        firstMirror=interior=undefined
        repeatedMirror=false
      }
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
    const speed=(v:number)=>Math.round(Math.abs(v)*3.6)+' km/h'
    function other(label:string,z:number,v:number,halfLength?:number) {
      const {gap,position}=laneSpacing(frame,z,halfLength)
      const spacing=position==='alongside' ? text.alongside : (gap<1 ? distance(gap) : number.format(gap)+' m')+' '+text[position]
      return label+' · '+speed(v)+' · '+spacing
    }
    const lines=[(exampleCar ?? text.own)+' · '+speed(frame.speed),other(frame.zipper?text.first:text.car,frame.trafficZ,frame.trafficSpeed)]
    if(frame.zipper) lines.push(other(text.follower,frame.zipper.followerZ,frame.zipper.followerSpeed))
    const a=frame.rearAmbulance
    if(a) lines.push(other(text.ambulance,a.z,a.speed,ambulanceBody.y))
    const conflict=frame.phase==='approach' ? laneChangeConflict(frame) : undefined
    const hint=conflict ? cityCueText[language].conflict[conflict] :
      frame.busLane?lane.busLaneTip:frame.zipper?lane.zipperTip:a?lane.ambulanceTip:text.compare
    const success=exampleCar ? text.finished : city.laneClear
    const message=advice(frame.tick) ?? (frame.outcome==='finished' && !frame.events.length?success:hint)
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
