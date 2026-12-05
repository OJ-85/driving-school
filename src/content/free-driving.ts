import { importRoadNetwork } from './road-network'
import { crossingPaint } from './crossing-road'
import { shortestPath } from './shortest-path'

export const freeDriveId = 'koivula-free-drive-v1'
export const freeCrossing = {z:-45,halfWidth:5,startX:6.5,endX:-6.5}
export const freeCrossingPaint = crossingPaint(-freeCrossing.halfWidth,freeCrossing.halfWidth,freeCrossing.z,3)
export const freeDestinations = ['none','library','park','market'] as const
export type FreeDestination = typeof freeDestinations[number]
const rows = [
  ['library','north','park'],
  ['west','square','east'],
  ['southwest','south','market'],
]
const horizontal = ['Kirjastokatu','Torikatu','Eteläkatu']
const vertical = ['Koivukatu','Keskuskatu','Puistokatu']
const street = (name:string,nodes:string[]) => ({name,nodes,width:10,limit:30})
const streets = importRoadNetwork({
  nodes:rows.flatMap((row,z) => row.map((id,x) => ({id,x:(x-1)*90,z:(z-1)*90}))),
  streets:[...rows.map((row,i) => street(horizontal[i],row)),
    ...vertical.map((name,i) => street(name,rows.map(row => row[i])))],
})
// The road strips meet at node centres. Fill the entire crossing, including the outside of a corner.
const crossings = [...streets.nodes.values()].map(({x,z}) => ({x,z,width:10,length:10,heading:0}))
export const freeRoad = {...streets,crossings,surfaces:[...streets.surfaces,...crossings],signs:[{x:6.5,z:55,limit:30}]}
export const freeLanes = [...freeRoad.outgoing.values()].flatMap(outgoing => [...outgoing.values()])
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
