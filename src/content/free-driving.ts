import { importRoadNetwork, type RoadStrip } from './road-network'
import { crossingPaint } from './crossing-road'
import { shortestPath } from './shortest-path'

export const freeDriveId = 'koivula-free-drive-v1'
export const freeNavigationVersion = 66
export const freeTurnTimingVersion = 83
export const freeSignalTimingVersion = 84
export type FreeNavigationVersion = typeof freeNavigationVersion | typeof freeTurnTimingVersion | typeof freeSignalTimingVersion
export function supportsFreeNavigation(version:unknown): version is FreeNavigationVersion {
  return version===freeNavigationVersion || version===freeTurnTimingVersion || version===freeSignalTimingVersion
}
export const freeCrossing = {z:-45,halfWidth:5,startX:6.5,endX:-6.5}
export const freeCrossingPaint = crossingPaint(-freeCrossing.halfWidth,freeCrossing.halfWidth,freeCrossing.z,3)
const cycleCrossingZ=-69
export const freeCycleCrossing={
  z:cycleCrossingZ,halfRoad:5,halfPath:1.75,ramp:1.2,height:0.14,startX:-16,endX:20,
  signs:[{x:5.7,z:cycleCrossingZ+2,direction:1},{x:-5.7,z:cycleCrossingZ-2,direction:-1}],
  marks:[-1,1].flatMap(side=>Array.from({length:10},(_,i)=>({x:-4.5+i,z:cycleCrossingZ+side*1.5,width:0.5,length:0.5}))),
}
// The unsigned path ends at each kerb. Its surface does not extend across the road.
export const unsignedPathEnds=[
  {from:freeCycleCrossing.startX-2.5,to:-freeCycleCrossing.halfRoad},
  {from:freeCycleCrossing.halfRoad,to:freeCycleCrossing.endX+2.5},
]
export function cycleTableHeight(z:number) {
  const {halfPath,ramp,height}=freeCycleCrossing
  return height*Math.max(0,Math.min(1,1-(Math.abs(z-cycleCrossingZ)-halfPath)/ramp))
}
export const freeDestinations = ['none','library','park','market'] as const
export type FreeDestination = typeof freeDestinations[number]
const rows = [
  ['library','north','park'],
  ['west','square','east'],
  ['southwest','south','market'],
]
const horizontal = ['Kirjastokatu','Torikatu','Eteläkatu']
const vertical = ['Koivukatu','Keskuskatu','Puistokatu']
const width=10, pavementWidth=2.3
const street = (name:string,nodes:string[]) => ({name,nodes,width,pavementWidth,limit:30})
const streets = importRoadNetwork({
  nodes:rows.flatMap((row,z) => row.map((id,x) => ({id,x:(x-1)*90,z:(z-1)*90}))),
  streets:[...rows.map((row,i) => street(horizontal[i],row)),
    ...vertical.map((name,i) => street(name,rows.map(row => row[i])))],
})
// Each junction owns its square of asphalt and the four pavement corners.
// Adjacent strips meet at the edges without drawing a second surface on top.
const nodes=[...streets.nodes.values()]
const crossings=nodes.map(({x,z})=>({x,z,width,length:width,heading:0}))
const surfaces=streets.surfaces.map(strip=>({...strip,length:strip.length-width}))
const pavements:RoadStrip[]=streets.pavements.map(strip=>({...strip,length:strip.length-2*pavementWidth}))
const kerbWidth=.22
const kerbs:RoadStrip[]=streets.pavements.map(({lane,x,z,heading,length})=>{
  const offset=(pavementWidth-kerbWidth)/2
  return {x:x+lane.dz*offset,z:z-lane.dx*offset,width:kerbWidth,length,heading}
})
for(const node of nodes) {
  const offset=(width+pavementWidth)/2
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    pavements.push({x:node.x+sx*offset,z:node.z+sz*offset,width:pavementWidth,length:pavementWidth,heading:0})
  }
  // Continue the footway across every closed side of a T-junction or bend.
  const exits=[...streets.outgoing.get(node.id)!.values()]
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    if(exits.some(lane=>lane.dx===dx && lane.dz===dz)) continue
    const edge=(size:number)=>({
      x:node.x+dx*(width+size)/2,z:node.z+dz*(width+size)/2,
      width:size,length:width,heading:dx===0 ? Math.PI/2 : 0,
    })
    pavements.push(edge(pavementWidth))
    kerbs.push(edge(kerbWidth))
  }
}
export const freeRoad = {...streets,crossings,surfaces:[...surfaces,...crossings],pavements,kerbs,signs:[{x:6.5,z:55,limit:30}]}
export const freeLanes = [...freeRoad.outgoing.values()].flatMap(outgoing => [...outgoing.values()])
export const freeStops = new Map(freeLanes.filter(lane=>lane.street.name==='Torikatu' && lane.to.id!=='square').map(lane=>[
  lane,{setback:8,signX:lane.street.width/2+0.65},
] as const))

// Distances run from the junction centre along each directed lane.
const torikatuSigns = freeLanes.map(lane => {
  if (lane.street.name !== 'Torikatu') return []
  const verge = lane.street.width / 2 + 0.8
  return [{at:16,limit:40},{at:lane.length-16,limit:30}].map(sign => ({
    ...sign, x:lane.from.x+lane.dx*sign.at-lane.dz*verge, z:lane.from.z+lane.dz*sign.at+lane.dx*verge,
    yaw:Math.atan2(-lane.dx,-lane.dz),
  }))
})
export const freeLimitSigns = torikatuSigns.flat()
export function freeLimitAt(laneIndex:number, front:{x:number,z:number}) {
  const lane=freeLanes[laneIndex]
  const at=(front.x-lane.from.x)*lane.dx+(front.z-lane.from.z)*lane.dz
  let limit=lane.street.limit
  for (const sign of torikatuSigns[laneIndex]) if (at>=sign.at) limit=sign.limit
  return limit
}

const edges = freeLanes.map(lane => ({from:lane.from.id,to:lane.to.id,length:lane.length,lane}))
// Approach the next intersection in the direction of travel. An alternate turn there can start a new route.
const nextTurns = freeLanes.map(lane => freeDestinations.map(destination => {
  if (destination === 'none' || destination === lane.to.id) return
  const forward = edges.filter(edge => edge.from !== lane.to.id || edge.to !== lane.from.id)
  return shortestPath(forward,lane.to.id,destination)?.[0]?.lane
}))
export function freeTurn(lane:number,destination:number) {
  return nextTurns[lane][destination]
}

export const freeSpeedEvidence = {
  fi:(limit:number,over:string)=>`Rajoitus oli ${limit} km/h. Ylitys oli ${over} km/h.`,
  sv:(limit:number,over:string)=>`Gränsen var ${limit} km/h. Du körde ${over} km/h över gränsen.`,
  en:(limit:number,over:string)=>`The limit was ${limit} km/h. Your speed was ${over} km/h over the limit.`,
}

export const freeCycleStrength={
  fi:'Annoit pyöräilijän ylittää Keskuskadun esteettä.',
  sv:'Du lät cyklisten korsa Keskuskatu utan hinder.',
  en:'You gave the cyclist room to cross Keskuskatu.',
}

export const freePositionTips = {
  fi:{lane:'Pidä auto omalla kaistallasi tien keskikohdan oikealla puolella.',edge:'Seuraa tien reunaa ja jätä auton kyljen ja reunan väliin tilaa.'},
  sv:{lane:'Håll bilen i det egna körfältet till höger om vägens mitt.',edge:'Följ vägkanten med blicken och lämna utrymme mellan bilen och kanten.'},
  en:{lane:'Stay in your lane to the right of the centre of the road.',edge:'Watch the road edge and leave room between it and the side of your car.'},
}

export const freeTurnObservationText = {
  fi:{mirror:'Katso oikeaan sivupeiliin ennen oikealle kääntymistä.',shoulder:'Tarkista oikea katve katsomalla olan yli ennen käännöstä.',strength:'Tarkistit peilin ja kääntymissuunnan katveen ennen käännöstä.'},
  sv:{mirror:'Titta i höger sidospegel innan du svänger höger.',shoulder:'Kontrollera döda vinkeln över höger axel innan du svänger.',strength:'Du kontrollerade spegeln och döda vinkeln på den sida du svängde åt.'},
  en:{mirror:'Check your right side mirror before turning right.',shoulder:'Look over your right shoulder before you start turning.',strength:'You checked the mirror and the blind spot on the side you turned towards.'},
}

export const freeCyclePassText = {
  fi:{title:'Pyöräilijän sivuutus läheltä',tip:'Hidasta ennen pyörätietä ja jätä pyöräilijälle enemmän tilaa.'},
  sv:{title:'Nära kollision med en cyklist',tip:'Sänk farten före cykelbanan och lämna mer utrymme åt cyklisten.'},
  en:{title:'Near miss with the cyclist',tip:'Slow down before the cycle path and leave the cyclist more room.'},
}

export const freeCarPassText = {
  fi:{title:'Toisen auton sivuutus läheltä',tip:'Hidasta ajoissa ja jätä autojen väliin enemmän tilaa.',section:'Vapaan ajon turvaväli'},
  sv:{title:'Nära kollision med en annan bil',tip:'Sänk farten i god tid och lämna mer utrymme mellan bilarna.',section:'Säkerhetsavstånd i fri körning'},
  en:{title:'Near miss with another car',tip:'Slow down earlier and leave more space between the cars.',section:'Free-driving clearance criterion'},
}

export const freeSignalText = {
  fi:{missing:'Kääntymisen suuntamerkki puuttui',late:'Suuntamerkki tuli liian myöhään',wrong:'Suuntamerkki osoitti väärään suuntaan',cancelled:'Suuntamerkki sammui kesken käännöksen',strength:'Näytit suuntamerkin ajoissa valitsemaasi kääntymissuuntaan.'},
  sv:{missing:'Blinkers saknades vid svängen',late:'Du blinkade för sent',wrong:'Du blinkade åt fel håll',cancelled:'Blinkersen slocknade mitt i svängen',strength:'Du blinkade i god tid åt det håll du svängde.'},
  en:{missing:'Turn signal missing',late:'Turn signal started too late',wrong:'Turn signal indicated the wrong direction',cancelled:'Turn signal cancelled during the turn',strength:'You signalled in good time for the turn you took.'},
}

export const freeText = {
  fi:{mode:'Vapaa ajo',title:'Vapaa ajo Koivulassa',brief:'Valitse määränpää tai aja ilman opastusta. Voit kääntyä mille kadulle tahansa ja päättää ajon itse.',
    destination:'Navigaattori',places:['Ei opastusta','Kirjasto','Puisto','Tori'],finish:'Päätä ajo',ended:'Vapaan ajon palaute',arrived:'Määränpää saavutettu',ahead:'Jatka suoraan',left:'Käänny vasemmalle',right:'Käänny oikealle',road:'Nykyinen katu',distance:'Ajettu matka',contact:'Osuma toiseen autoon',contactTip:'Seuraa toisen auton ajolinjaa ja jätä turvallinen väli.',edge:'Auto poistui ajoradalta',strength:'Pidit auton ajoradalla ja noudatit nopeusrajoitusta.',review:'Tarkastele reittiä ja ajon aikana kirjattuja havaintoja.'},
  sv:{mode:'Fri körning',title:'Fri körning i Koivula',brief:'Välj ett mål eller kör utan vägvisning. Du kan svänga in på vilken gata du vill och avsluta körningen själv.',
    destination:'Navigator',places:['Ingen vägvisning','Biblioteket','Parken','Torget'],finish:'Avsluta körningen',ended:'Respons på fri körning',arrived:'Du är framme',ahead:'Fortsätt rakt fram',left:'Sväng vänster',right:'Sväng höger',road:'Nuvarande gata',distance:'Körd sträcka',contact:'Kollision med en annan bil',contactTip:'Följ den andra bilens färdlinje och lämna tillräckligt med utrymme.',edge:'Bilen lämnade körbanan',strength:'Du höll bilen på körbanan och följde hastighetsbegränsningen.',review:'Granska rutten och händelserna från körningen.'},
  en:{mode:'Free driving',title:'Free driving in Koivula',brief:'Choose a destination or drive without directions. You can take any street and finish the drive whenever you choose.',
    destination:'Navigator',places:['No directions','Library','Park','Market square'],finish:'Finish drive',ended:'Free driving feedback',arrived:'Destination reached',ahead:'Continue straight',left:'Turn left',right:'Turn right',road:'Current street',distance:'Distance driven',contact:'Collision with another car',contactTip:'Watch the other car’s path and leave enough space.',edge:'The car left the roadway',strength:'You stayed on the roadway and observed the speed limit.',review:'Review your route and the events recorded during your drive.'},
}
export const freeLesson = {id:freeDriveId,kind:freeText.fi.mode,title:freeText.fi.title,brief:freeText.fi.brief,area:'Asuntoalue',
  place:'Keskuskatu',scene:'Koivulan asuinkadut',finished:freeText.fi.ended,collision:'',other:'',review:freeText.fi.review}
