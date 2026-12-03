import legs from './exam-route-legs.json'

type Leg = typeof legs[number]
type Section = Leg['sections'][number]

// The other public-road stages contribute at least 16 minutes on the reference drive.
// Timing at the posted limits gives a conservative estimate for the rural leg.
export function routeTiming(sections:readonly Section[],length:number) {
  let roadSeconds=16*60, highLimitSeconds=0, includes80=false
  sections.forEach((section,i)=>{
    const seconds=((sections[i+1]?.at ?? length)-section.at)*3.6/section.limit
    roadSeconds+=seconds
    if(section.limit>=60) highLimitSeconds+=seconds
    if(section.limit===80 && seconds>0) includes80=true
  })
  return {roadSeconds,highLimitSeconds,includes80,eligible:roadSeconds>=45*60 && highLimitSeconds>=roadSeconds/3 && includes80}
}

function connect(node:string,visited:readonly string[]=[]):Leg[][] {
  if(node==='jarvi') return [[]]
  if(visited.includes(node)) return []
  return legs.filter(l=>l.from===node).flatMap(l=>connect(l.to,[...visited,node]).map(rest=>[l,...rest]))
}

// The order of these paths is part of the v1 replay format.
export const generatedRoads=connect('harju').map(path=>{
  let finishDistance=0
  const sections:Section[]=[], bends:Leg['bends']=[]
  for(const leg of path){
    for(const s of leg.sections) sections.push({...s,at:s.at+finishDistance})
    for(const b of leg.bends) bends.push({...b,at:b.at+finishDistance})
    finishDistance+=leg.length
  }
  const itinerary=[...new Set(sections.map(s=>s.name))].join(' – ')
  return {sections,bends,finishDistance,itinerary,timing:routeTiming(sections,finishDistance)}
}).filter(road=>road.timing.eligible)
if(!generatedRoads.length) throw Error('Koereitit eivät täytä reittivaatimuksia.')

export function ruralRouteIndex(seed:number) {return (seed>>>0)%generatedRoads.length}
