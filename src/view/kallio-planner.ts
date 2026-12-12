import type { LessonLanguage } from '../content/lesson-translations'
import { kallioCyclistText, signedCrossingText } from '../content/kallio-crossings'
import { buildStreetGraph, findStreetRoute, placeName } from '../content/kallio-routing'
import { arrivalDescription, hasKallioOncoming, kallioMeetingText, kallioTurnBans, plannedRoadWidth, plannedRoute, routePoint, type KallioEndpoints } from '../content/kallio-route-drive'
import { turnBanLabel } from '../content/kallio-turn-ban'
import { signUrl } from '../content/traffic-signs'
import bans from '../../data/osm/kallio-turns-v1.osm.json'

const words = {
  fi:{title:'Suunnittele reitti',from:'A · Lähtö',to:'B · Määränpää',
    same:'Valitse eri lähtöpaikka ja määränpää.',missing:'Näiden paikkojen välillä ei ole ajoreittiä tässä karttaotteessa.',distance:'Reitin pituus',
    follow:'Lähde liikkeelle',straight:'Jatka suoraan',left:'Käänny vasemmalle',right:'Käänny oikealle',listen:'Kuuntele reittiohjeet',stop:'Lopeta kuuntelu'},
  sv:{title:'Planera en rutt',from:'A · Start',to:'B · Mål',
    same:'Välj olika platser för start och mål.',missing:'Det finns ingen körväg mellan platserna inom detta kartutsnitt.',distance:'Ruttens längd',
    follow:'Följ',straight:'Fortsätt rakt fram på',left:'Sväng vänster in på',right:'Sväng höger in på',listen:'Lyssna på vägbeskrivningen',stop:'Sluta lyssna'},
  en:{title:'Plan a route',from:'A · Start',to:'B · Destination',
    same:'Choose a different start and destination.',missing:'No driving route connects these places within this map extract.',distance:'Route length',
    follow:'Follow',straight:'Continue straight onto',left:'Turn left onto',right:'Turn right onto',listen:'Listen to directions',stop:'Stop listening'},
}

export function createPlanner(map:Parameters<typeof buildStreetGraph>[0],language:()=>LessonLanguage,volume:()=>number,redraw:()=>void,choose:(selection:KallioEndpoints)=>void) {
  const graph = buildStreetGraph(map,bans)
  const details = document.querySelector<HTMLDetailsElement>('#kallio-planner')!
  const from = document.querySelector<HTMLSelectElement>('#kallio-from')!, to = document.querySelector<HTMLSelectElement>('#kallio-to')!
  const info = document.getElementById('kallio-info')!, list = document.getElementById('kallio-directions')!
  const listen = document.querySelector<HTMLButtonElement>('#kallio-listen')!
  const drive = document.querySelector<HTMLButtonElement>('#drive-kallio-route')!
  drive.addEventListener('click',()=>choose({from:from.value,to:to.value}))
  const synth = window.speechSynthesis
  let utterance:SpeechSynthesisUtterance|undefined
  function voice() {
    return synth?.getVoices().find(v=>v.localService && v.lang.split(/[-_]/)[0].toLowerCase()===language())
  }
  function updateVoice() {
    listen.hidden = !details.open || !list.childElementCount || !volume() || !voice() || !window.SpeechSynthesisUtterance
    listen.textContent = words[language()][utterance ? 'stop' : 'listen']
  }
  function silence() {
    if (utterance) { utterance = undefined; synth.cancel(); updateVoice() }
  }
  listen.addEventListener('click',()=>{
    if (utterance) { silence(); return }
    const speaker = voice()
    if (!speaker || !volume()) return
    const message = new SpeechSynthesisUtterance(Array.from(list.children,li=>li.textContent).join('. '))
    message.lang = speaker.lang
    message.voice = speaker
    message.volume = volume()
    message.onend = message.onerror = () => { if (utterance===message) { utterance=undefined; updateVoice() } }
    utterance = message
    updateVoice()
    synth.speak(message)
  })
  synth?.addEventListener('voiceschanged',updateVoice)
  details.closest('dialog')!.addEventListener('close',silence)
  details.addEventListener('toggle',redraw)
  from.addEventListener('change',redraw)
  to.addEventListener('change',redraw)
  details.hidden = false
  function render() {
    const t = words[language()]
    details.querySelector('summary')!.textContent = t.title
    details.querySelector('label[for=kallio-from]')!.textContent = t.from
    details.querySelector('label[for=kallio-to]')!.textContent = t.to
    drive.textContent={fi:'Aja valittu reitti',sv:'Kör den valda rutten',en:'Drive selected route'}[language()]
    const options = graph.places.map(place=>({id:place.id,label:placeName(place,language())})).sort((a,b)=>a.label.localeCompare(b.label,language()))
    for (const [select,defaultId] of [[from,'1525997431'],[to,'edge-75718296-2-1']] as const) {
      const previous = select.value
      select.replaceChildren(...options.map(p=>new Option(p.label,p.id)))
      select.value = previous || defaultId
    }
  }
  function draw(svg:SVGSVGElement) {
    silence()
    const active = details.open, t = words[language()]
    document.getElementById('kallio-street-choice')!.hidden = active
    list.replaceChildren()
    list.hidden = !active
    drive.hidden = !active
    drive.disabled = true
    document.getElementById('open-kallio-drive')!.hidden=active
    document.getElementById('open-kallio-yield')!.hidden=active
    updateVoice()
    if (!active) return
    const ns = 'http://www.w3.org/2000/svg'
    function showRestriction(ban:typeof kallioTurnBans[number]) {
      const marker=document.createElementNS(ns,'image')
      marker.setAttribute('href',signUrl(ban.code))
      marker.setAttribute('x',String(ban.x-5))
      marker.setAttribute('y',String(ban.z-5))
      marker.setAttribute('width','10')
      marker.setAttribute('height','10')
      marker.setAttribute('data-turn-ban',String(ban.id))
      const title=document.createElementNS(ns,'title')
      title.textContent=turnBanLabel(ban,language())
      marker.append(title)
      svg.append(marker)
      info.textContent+=' · '+title.textContent
    }
    const route = findStreetRoute(graph,from.value,to.value)
    if (!route?.length) {
      info.textContent = route ? t.same : t.missing
      // Only explain a ban if lifting that restriction alone connects the endpoints.
      if (!route) for (const ban of kallioTurnBans) {
        const remaining=bans.filter(b=>b.id!==ban.id)
        if (findStreetRoute({...graph,bans:remaining},from.value,to.value)?.length) showRestriction(ban)
      }
      svg.setAttribute('aria-label',t.title+' · '+info.textContent)
      return
    }
    const metres = (length:number)=>Math.round(length).toLocaleString(language())+' m'
    drive.disabled = false
    const distance = metres(route.reduce((total,leg)=>total+leg.length,0))
    const start = from.selectedOptions[0].text, end = to.selectedOptions[0].text
    const driveRoute=plannedRoute({from:from.value,to:to.value})
    const pedestrians={fi:'Jalankulkijoita reitillä',sv:'Fotgängare längs rutten',en:'Pedestrians on this drive'}[language()]
    const count=driveRoute.walkingSites.length
    const signed=driveRoute.walkingSites.filter(s=>s.signId!==undefined).length
    const signHint=signedCrossingText[language()].label
    info.textContent = t.distance+' · '+distance+(count ? ' · '+pedestrians+' · '+count : '')+(signed ? ' · '+signHint+' · '+signed : '')+
      (driveRoute.cyclingSite ? ' · '+kallioCyclistText[language()].preview : '')+
      (hasKallioOncoming(driveRoute) ? ' · '+kallioMeetingText[language()].preview : '')
    const instructions=driveRoute.steps.map((s,i,steps)=>{
      const sameRoad=s.road.name===steps[i-1]?.road.name
      const action=language()==='en' && sameRoad && s.maneuver==='straight' ? 'Continue straight on' : t[s.maneuver]
      return action+(language()==='fi' ? ' · ' : ' ')+(language()==='sv' && s.road.sv || s.road.name)+' · '+metres(Math.min(s.length,driveRoute.arrivalAt-s.at))
    })
    for (const text of [...instructions,arrivalDescription(driveRoute,language())]) {
      const li = document.createElement('li')
      li.textContent = text
      list.append(li)
    }
    const line = document.createElementNS(ns,'path')
    const trace=(points:{x:number;z:number}[])=>'M'+points.map(p=>p.x+','+p.z).join('L')
    const finish=routePoint(driveRoute,driveRoute.arrivalAt)
    line.setAttribute('d',trace([...driveRoute.segments.filter(s=>s.at<driveRoute.arrivalAt),finish]))
    line.setAttribute('fill','none')
    line.setAttribute('stroke','#8b2821')
    line.setAttribute('stroke-width','3')
    line.setAttribute('stroke-linejoin','round')
    line.setAttribute('data-route','')
    svg.append(line)
    const rest=document.createElementNS(ns,'path')
    rest.setAttribute('d',trace([finish,...driveRoute.segments.filter(s=>s.at>driveRoute.arrivalAt),routePoint(driveRoute,driveRoute.length)]))
    rest.setAttribute('fill','none')
    rest.setAttribute('stroke','#8b2821')
    rest.setAttribute('stroke-width','1.4')
    rest.setAttribute('stroke-dasharray','2 2')
    svg.append(rest)
    const arrival=document.createElementNS(ns,'path')
    const points=driveRoute.through ? [0,plannedRoadWidth/2].map(right=>routePoint(driveRoute,driveRoute.bayStart,right)) :
      Array.from({length:10},(_,i)=>routePoint(driveRoute,driveRoute.bayStart+i,plannedRoadWidth/4))
    arrival.setAttribute('d',trace(points))
    arrival.setAttribute('stroke',driveRoute.through ? '#1760ac' : '#167040')
    arrival.setAttribute('stroke-width',driveRoute.through ? '2' : String(plannedRoadWidth/2))
    arrival.setAttribute('fill','none')
    arrival.setAttribute('data-arrival',driveRoute.through ? 'through' : 'bay')
    // Keep endpoint letters legible even when the real endpoint lies on the map border.
    for (const [label,point] of [['A',route[0].start],['B',route[route.length-1].end]] as const) {
      const x = Math.max(-map.width/2+5,Math.min(map.width/2-5,point[0]))
      const z = Math.max(-map.height/2+5,Math.min(map.height/2-5,point[1]))
      const circle = document.createElementNS(ns,'circle'), letter = document.createElementNS(ns,'text')
      circle.setAttribute('cx',String(x)); circle.setAttribute('cy',String(z)); circle.setAttribute('r','5')
      circle.setAttribute('fill','#572221')
      letter.setAttribute('x',String(x)); letter.setAttribute('y',String(z+2.2))
      letter.setAttribute('text-anchor','middle'); letter.setAttribute('font-size','6.5'); letter.setAttribute('fill','white')
      letter.textContent = label
      svg.append(circle,letter)
    }
    svg.append(arrival)
    for (const {ban} of driveRoute.turnBans) showRestriction(ban)
    svg.setAttribute('aria-label',t.from+' · '+start+' — '+t.to+' · '+end+' · '+info.textContent)
    updateVoice()
  }
  return {render,draw,get active(){return details.open}}
}
