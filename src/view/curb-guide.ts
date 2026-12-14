import type {LessonLanguage} from '../content/lesson-translations'
import {parkingText} from '../content/parking-text'
import {parkingRoads} from '../content/road-scenarios'
import {discClockTime,parkingCrosswalkPosition,parkingJunctionPosition,parkingPosition,
  parkingSignAt,roundedDiscMinute,type ParkingState} from '../sim/parking'
import {bodyPoint} from '../sim/vehicle'
import {parkingMoment} from './parking-review'

const copy={
  fi:{title:'Paikka kadun reunassa',inside:'Koko auto reunakaistalla',outside:'Auto osittain tai kokonaan alueen ulkopuolella',
    angle:'Tarkista auton suunta',zone:'Keltainen viiva näyttää auton kohdalla vaikuttavan merkin alueen.'},
  sv:{title:'Plats vid gatukanten',inside:'Hela bilen vid kanten',outside:'Helt eller delvis utanför området',
    angle:'Kontrollera bilens riktning',zone:'Den gula linjen visar var märket som gäller för bilen är i kraft.'},
  en:{title:'Position at the kerb',inside:'Whole car in the kerbside strip',outside:'Partly or fully outside the strip',
    angle:'Check the direction of the car',zone:'The yellow line shows the stretch covered by the sign that applies to your car.'},
}

// Start the ruler at the extreme body corner along the road axis used by the grader.
function ruler(frame:ParkingState,axis:'x'|'z',edge:number) {
  const corners=[-2.2,2.2].flatMap(z=>[-.9,.9].map(x=>bodyPoint(frame,x,z)))
  const start=corners.reduce((a,b)=>Math.abs(a[axis]-edge)<=Math.abs(b[axis]-edge)?a:b)
  return 'M'+start.x+' '+start.z+(axis==='z'?' V':' H')+edge
}

export function curbGuide(end:ParkingState,language:LessonLanguage,arrival?:{tick:number,minute:number}) {
  const {junction,crosswalk,signedCurb,outerEdge}=parkingRoads.get(end.scenarioId)!
  const text=copy[language],tips=parkingText[language]
  function describe(frame:ParkingState,advice?:string) {
    const {inside,aligned}=parkingPosition(frame)
    const label=parkingMoment(frame,language,arrival)
    const lines=[label,inside?text.inside:text.outside]
    if(!aligned) lines.push(text.angle)
    let tip=junction?tips.junctionTip:crosswalk?tips.crossingTip:
      signedCurb?.task==='passenger'?tips.passengerTip:tips.shoppingTip
    if(arrival && frame.tick>=arrival.tick) {
      const rounded=roundedDiscMinute(arrival.minute)
      tip=tips.allowed(discClockTime(rounded,language),discClockTime(rounded+30,language))
    } else if(parkingSignAt(frame)) tip+=' '+text.zone
    return {label,reading:lines.join('\n'),message:advice ?? tip}
  }

  function lines(frame:ParkingState) {
    let gap='',limit='',zone=''
    if(crosswalk) {
      const {side}=parkingCrosswalkPosition(frame)!
      const south=frame.x>=0
      const boundary=south?crosswalk.nearZ+crosswalk.clearance:crosswalk.farZ-crosswalk.clearance
      limit='M0 '+boundary+' H'+(south?outerEdge:-outerEdge)
      if(side!=='on') gap=ruler(frame,'z',(side==='before')===south?crosswalk.nearZ:crosswalk.farZ)
    } else if(junction) {
      const {side}=parkingJunctionPosition(frame)!
      // The street scene already draws the extended edges and the five-metre lines.
      if(side==='side-street') {
        limit='M'+(-outerEdge-junction.clearance)+' '+(junction.z-junction.width/2)+' v'+junction.width
        gap=ruler(frame,'x',-outerEdge)
      } else if(side!=='in') gap=ruler(frame,'z',junction.z+(side==='before'?1:-1)*junction.width/2)
    } else if(signedCurb) {
      const {noStoppingZ,noParkingZ,parkingPlaceZ,endZ}=signedCurb
      const sign=parkingSignAt(frame)
      if(sign) {
        const [from,to]=({C37:[noStoppingZ,noParkingZ],C38:[noParkingZ,parkingPlaceZ],E2:[parkingPlaceZ,endZ]})[sign]
        zone='M'+(outerEdge-.6)+' '+from+' H'+outerEdge+' V'+to+' h-.6'
      }
    }
    return {gap,limit,zone}
  }
  return {title:text.title,describe,lines}
}
